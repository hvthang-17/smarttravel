part of '../trip_wizard_screen.dart';

extension _WizardSubmission on _TripWizardScreenState {
  String _formatDate(DateTime dt) {
    return '${dt.year}-${dt.month.toString().padLeft(2, '0')}-${dt.day.toString().padLeft(2, '0')}';
  }

  bool _validDates() {
    final today = planningToday();
    final end = _startDate.add(Duration(days: _selectedDays - 1));
    if (!_startDate.isBefore(today) &&
        !end.isAfter(today.add(const Duration(days: 365)))) {
      return true;
    }
    _feedback(
        'Ngày chuyến đi phải nằm trong khoảng từ hôm nay đến 365 ngày tới.');
    return false;
  }

  void _feedback(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: AppText(message)));
  }

  double? _parseCoordinate(String raw, int boundary) {
    final text = raw.trim().replaceAll(',', '.');
    if (!RegExp(r'^[+-]?\d+(?:\.\d{1,7})?$').hasMatch(text)) return null;
    final value = double.tryParse(text);
    return value != null && value.abs() <= boundary ? value : null;
  }

  String _newGenerationKey() {
    final random = Random.secure();
    return List.generate(
            16, (_) => random.nextInt(256).toRadixString(16).padLeft(2, '0'))
        .join();
  }

  Future<void> _submitWizard() async {
    if (_submitting) return;
    FocusScope.of(context).unfocus();
    if (!ref.read(authNotifierProvider).isAuthenticated) {
      _showLoginRequiredDialog();
      return;
    }
    if (_pendingRecovered) {
      _draftUpdate(() => _submitting = true);
      try {
        await _recoverPending();
      } finally {
        if (mounted) _draftUpdate(() => _submitting = false);
      }
      return;
    }
    if (!_validDates()) return;
    if (_budgetVnd <= 0) {
      _feedback('Nhập ngân sách lớn hơn 0 ở bước Ngân sách.');
      return;
    }
    final activeCodes = ref.read(profileCategoriesProvider).valueOrNull;
    if (_selectedCategories.isNotEmpty &&
        (activeCodes == null ||
            !_selectedCategories.every(activeCodes.contains))) {
      _feedback('Kiểm tra danh mục ở bước Sở thích trước khi tạo chuyến.');
      return;
    }
    if (_favoriteIds.isNotEmpty) {
      final available = ref.read(favoritesProvider).valueOrNull;
      if (available == null ||
          !_favoriteIds.every((id) => available.any((item) => item.id == id))) {
        _feedback('Kiểm tra lại các điểm đã lưu ở bước Sở thích.');
        return;
      }
    }

    final lat = _parseCoordinate(_latitude.text, 90);
    final lon = _parseCoordinate(_longitude.text, 180);
    final hasCoordinateInput =
        _latitude.text.trim().isNotEmpty || _longitude.text.trim().isNotEmpty;
    if (hasCoordinateInput && (lat == null || lon == null)) {
      _feedback(
          'Nhập đủ vĩ độ −90 đến 90 và kinh độ −180 đến 180, tối đa 7 số thập phân.');
      return;
    }

    final end = _startDate.add(Duration(days: _selectedDays - 1));
    final title = _titleController.text.trim();
    final origin = _startingPointController.text.trim();
    final input = ItineraryRequestModel(
      title: title.isEmpty ? 'Chuyến đi Đà Nẵng $_selectedDays ngày' : title,
      startDate: _formatDate(_startDate),
      endDate: _formatDate(end),
      travelersCount: _travelersCount,
      maxBudgetVnd: _budgetVnd,
      pace: _selectedPace,
      transport: _selectedTransport,
      originName: origin.isEmpty ? null : origin,
      originLatitude: lat,
      originLongitude: lon,
      preferredCategories: _selectedCategories.toList()..sort(),
      favoriteDestinationIds: (_favoriteIds.toList()..sort()),
      requiredDestinationIds: _required.keys.toList()..sort(),
      excludedDestinationIds: _excluded.keys.toList()..sort(),
    );
    if (_pendingRequest != null &&
        jsonEncode({..._pendingRequest!}..remove('generationKey')) !=
            jsonEncode(input.toJson())) {
      _feedback(
          'Có yêu cầu đang chờ. Hãy kiểm tra kết quả hoặc bỏ yêu cầu trước khi tạo chuyến khác.');
      return;
    }
    final key =
        _pendingRequest?['generationKey'] as String? ?? _newGenerationKey();
    _pendingRequest ??= input.withGenerationKey(key).toJson();
    _pendingAt ??= DateTime.now().toUtc();
    final owner = _ownerId;
    final token = _ownerToken;
    _draftUpdate(() {
      _submitting = true;
      _generationError = null;
    });
    try {
      await _persistNow();
      if (!mounted || !_active(owner, token)) return;
      if (_pendingRecovered ||
          DateTime.now().toUtc().difference(_pendingAt!) >=
              const Duration(days: 7)) {
        await _recoverPending();
        return;
      }
      final result = await ref
          .read(itineraryNotifierProvider.notifier)
          .generateItinerary(input.withGenerationKey(key));
      if (!mounted || !_active(owner, token)) return;
      if (result != null) {
        await _openGenerated(result.id);
      } else {
        final rejected = ref.read(itineraryNotifierProvider);
        if ([400, 404, 422].contains(rejected.errorStatus)) {
          _pendingRequest = null;
          _pendingAt = null;
          _pendingRecovered = false;
        } else {
          _pendingRecovered = true;
        }
        await _persistNow();
        if (!mounted || !_active(owner, token)) return;
        final error = ref.read(itineraryNotifierProvider).errorMessage ??
            'Không thể tạo lịch trình. Hãy thử lại.';
        _draftUpdate(() => _generationError = error);
        if (_favoriteIds.isNotEmpty) {
          await ref.read(favoritesProvider.notifier).reload();
        }
      }
    } catch (error) {
      if (mounted && _active(owner, token)) {
        _draftUpdate(() => _generationError =
            'Chưa thể hoàn tất yêu cầu. Bản đang sửa vẫn được giữ; hãy kiểm tra kết nối và bộ nhớ rồi thử lại.');
      }
    } finally {
      if (mounted && _active(owner, token)) {
        _draftUpdate(() => _submitting = false);
      }
    }
  }

  void _showLoginRequiredDialog() {
    showDialog<void>(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          shape: const RoundedRectangleBorder(
            borderRadius: BorderRadius.all(Radius.circular(16)),
          ),
          title: const AppText('Yêu cầu đăng nhập'),
          content: const AppText(
            'Vui lòng đăng nhập tài khoản để lưu trữ và quản lý lịch trình cá nhân của bạn.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const AppText('Để sau',
                  style: TextStyle(color: Color(0xFF64748B))),
            ),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF0077B6),
              ),
              onPressed: () {
                Navigator.of(ctx).pop();
                context.push('/login');
              },
              child: const AppText('Đăng nhập ngay'),
            ),
          ],
        );
      },
    );
  }
}
