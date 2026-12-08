part of '../trip_wizard_screen.dart';

extension _DraftPersistence on _TripWizardScreenState {
  bool _active(int? id, String? token) =>
      id != null && token != null && _session.ownsSession(id, token);

  Map<String, dynamic> _captureDraft() => {
        'form': {
          'step': _currentStep,
          'days': _selectedDays,
          'startDate': _startDate.toIso8601String(),
          'budget': _budgetVnd,
          'budgetText': _budgetController.text,
          'travelers': _travelersCount,
          'categories': _selectedCategories.toList()..sort(),
          'pace': _selectedPace,
          'favorites': _favoriteIds.toList()..sort(),
          'required': _required.values.map((point) => point.toJson()).toList(),
          'excluded': _excluded.values.map((point) => point.toJson()).toList(),
          'title': _titleController.text,
          'origin': _startingPointController.text,
          'latitude': _latitude.text,
          'longitude': _longitude.text,
          'transport': _selectedTransport,
        },
        if (_pendingRequest != null)
          'pending': {
            'request': _pendingRequest,
            'createdAt': _pendingAt!.toIso8601String(),
            if (_resolvedTripId != null) 'resultId': _resolvedTripId,
          },
      };

  void _scheduleDraft() {
    if (_loadingDraft || _savedDraft != null || !_active(_ownerId, _ownerToken)) {
      return;
    }
    _hasAdvanced = true;
    _saveTimer?.cancel();
    _saveTimer = Timer(
        const Duration(milliseconds: 250), () => unawaited(_persistQuietly()));
  }

  Future<void> _persistNow() async {
    _saveTimer?.cancel();
    if (_loadingDraft || _savedDraft != null || !_active(_ownerId, _ownerToken)) {
      return;
    }
    final id = _ownerId!;
    final token = _ownerToken!;
    final value = _captureDraft();
    await _draftStore.save(id, value, () => _active(id, token));
  }

  Future<void> _persistQuietly() async {
    final id = _ownerId;
    final token = _ownerToken;
    try {
      await _persistNow();
    } catch (_) {
      if (mounted && _active(id, token)) {
        _draftUpdate(() => _draftNotice =
            'Không lưu được bản nhập trên máy. Bản đang sửa vẫn được giữ; hãy thử lại.');
      }
    }
  }

  Future<void> _loadDraft() async {
    final id = _ownerId;
    final token = _ownerToken;
    try {
      final saved = id == null || token == null
          ? null
          : await _draftStore.read(id, () => _active(id, token));
      if (!mounted || (id, token) != (_ownerId, _ownerToken)) return;
      _draftUpdate(() {
        _savedDraft = saved;
        _loadingDraft = false;
      });
    } catch (_) {
      if (!mounted || (id, token) != (_ownerId, _ownerToken)) return;
      _draftUpdate(() {
        _loadingDraft = false;
        _draftNotice =
            'Không đọc được bản nhập đã lưu. Bản mới chưa ghi đè dữ liệu cũ.';
        _savedDraft = {'unreadable': true};
      });
    }
  }

  void _changeSession(int? id, String? token) {
    _saveTimer?.cancel();
    _draftUpdate(() {
      _loadingDraft = true;
      _savedDraft = null;
      _pendingRequest = null;
      _pendingAt = null;
      _pendingRecovered = false;
      _checkingPending = false;
      _resolvedTripId = null;
      _generationError = null;
      _draftNotice = null;
      _submitting = false;
      _ownerId = id;
      _ownerToken = token;
      _currentStep = 1;
      _selectedDays = 3;
      _startDate = planningToday().add(const Duration(days: 1));
      _travelersCount = 2;
      _required.clear();
      _excluded.clear();
      _favoriteIds.clear();
      _hasAdvanced = false;
      _titleController.text = 'Chuyến đi Đà Nẵng 3 ngày 2 đêm';
      _startingPointController.clear();
      _latitude.clear();
      _longitude.clear();
      _applyProfile(ref.read(authNotifierProvider).travelerProfile);
    });
    unawaited(_loadDraft());
  }

  void _restoreDraft() {
    try {
      final saved = _savedDraft!;
      final form = Map<String, dynamic>.from(saved['form'] as Map);
      final date = DateTime.parse(form['startDate'] as String);
      final step = form['step'] as int;
      final days = form['days'] as int;
      final travelers = form['travelers'] as int;
      if (step < 1 ||
          step > 4 ||
          days < 1 ||
          days > 7 ||
          travelers < 1 ||
          travelers > 10) {
        throw const FormatException();
      }
      final required = (form['required'] as List)
          .map((row) =>
              DestinationModel.fromJson(Map<String, dynamic>.from(row as Map)))
          .toList();
      final excluded = (form['excluded'] as List)
          .map((row) =>
              DestinationModel.fromJson(Map<String, dynamic>.from(row as Map)))
          .toList();
      if ([...required, ...excluded]
          .any((point) => point.id == null || point.id! <= 0)) {
        throw const FormatException();
      }
      final pending = saved['pending'] == null
          ? null
          : Map<String, dynamic>.from(saved['pending'] as Map);
      final request = pending == null
          ? null
          : Map<String, dynamic>.from(pending['request'] as Map);
      if (request != null &&
          !RegExp(r'^[a-zA-Z0-9_-]{16,100}$')
              .hasMatch(request['generationKey'] as String)) {
        throw const FormatException();
      }
      _loadingDraft = true;
      _draftUpdate(() {
        _currentStep = step;
        _selectedDays = days;
        _startDate = date;
        _travelersCount = travelers;
        _budgetVnd = form['budget'] as int;
        _budgetController.text = form['budgetText'] as String;
        _selectedCategories =
            (form['categories'] as List).cast<String>().toSet();
        _selectedPace = form['pace'] as String;
        _selectedTransport = form['transport'] as String;
        _favoriteIds = (form['favorites'] as List).cast<int>().toSet();
        _required
          ..clear()
          ..addEntries(required.map((point) => MapEntry(point.id!, point)));
        _excluded
          ..clear()
          ..addEntries(excluded.map((point) => MapEntry(point.id!, point)));
        _titleController.text = form['title'] as String;
        _startingPointController.text = form['origin'] as String;
        _latitude.text = form['latitude'] as String;
        _longitude.text = form['longitude'] as String;
        _pendingRequest = request;
        _pendingAt = pending == null
            ? null
            : DateTime.parse(pending['createdAt'] as String);
        _resolvedTripId = pending?['resultId'] as int?;
        _pendingRecovered = request != null;
        _hasAdvanced = true;
        _savedDraft = null;
        _draftNotice =
            'Đã khôi phục bản nhập trên máy. Hãy kiểm tra lại ngày và các điểm đã chọn.';
        _loadingDraft = false;
      });
      ref.read(favoritesProvider.notifier).reload();
    } catch (_) {
      _loadingDraft = false;
      _draftUpdate(() => _draftNotice =
          'Bản nhập không tương thích. Hãy bỏ bản nhập để bắt đầu lại.');
    }
  }

  Future<void> _discardDraft() async {
    final id = _ownerId;
    final token = _ownerToken;
    if (id == null || token == null) return;
    try {
      await _draftStore.clear(id);
      if (mounted && _active(id, token)) _changeSession(id, token);
    } catch (_) {
      if (mounted && _active(id, token)) {
        _draftUpdate(
            () => _draftNotice = 'Không xóa được bản nhập. Hãy thử lại.');
      }
    }
  }

  Future<void> _openGenerated(int id) async {
    final owner = _ownerId;
    final token = _ownerToken;
    _pendingRecovered = true;
    _resolvedTripId = id;
    _generationError = null;
    // Keep the key until navigation, so a local write failure can recover the committed trip.
    await _persistNow();
    if (!mounted || !_active(owner, token)) return;
    ref.invalidate(tripDraftsProvider);
    context.push('/itineraries/$id');
  }

  Future<void> _recoverPending() async {
    final id = _ownerId;
    final token = _ownerToken;
    final request = _pendingRequest;
    if (!mounted || request == null || !_active(id, token) || _checkingPending) return;
    FocusScope.of(context).unfocus();
    _checkingPending = true;
    final wasSubmitting = _submitting;
    _draftUpdate(() => _submitting = true);
    try {
      final result = await ref
          .read(itineraryRepositoryProvider)
          .findGenerated(request['generationKey'] as String);
      if (!mounted || !_active(id, token)) return;
      if (result != null) {
        await _openGenerated(result.id);
        return;
      }
      _draftUpdate(() => _generationError =
          'Chưa tìm thấy kết quả. Yêu cầu có thể chưa tới máy chủ, đang xử lý hoặc chuyến đã bị xóa/dọn. Hãy kiểm tra Bản nháp; chỉ bỏ yêu cầu khi muốn bắt đầu tạo mới.');
    } catch (_) {
      if (mounted && _active(id, token)) {
        _draftUpdate(() => _generationError =
            'Chưa kiểm tra được kết quả. Hãy thử lại khi có kết nối; không tạo yêu cầu mới.');
      }
    } finally {
      if (mounted && _active(id, token)) {
        _draftUpdate(() {
          _checkingPending = false;
          _submitting = wasSubmitting;
        });
      }
    }
  }

  Future<void> _abandonPending() async {
    final id = _ownerId;
    final token = _ownerToken;
    final accepted = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
              title: const AppText('Bỏ yêu cầu đang chờ?'),
              content: const AppText(
                  'Chuyến có thể đã được tạo trên máy chủ. Bỏ yêu cầu không xóa chuyến đó; lần tạo tiếp theo có thể tạo thêm chuyến.'),
              actions: [
                TextButton(
                    onPressed: () => Navigator.pop(ctx, false),
                    child: const AppText('Hủy')),
                FilledButton(
                    onPressed: () => Navigator.pop(ctx, true),
                    child: const AppText('Bỏ yêu cầu'))
              ],
            ));
    if (accepted != true || !mounted || !_active(id, token)) return;
    _draftUpdate(() {
      _pendingRequest = null;
      _pendingAt = null;
      _pendingRecovered = false;
      _resolvedTripId = null;
      _generationError = null;
    });
    await _persistQuietly();
  }

}
