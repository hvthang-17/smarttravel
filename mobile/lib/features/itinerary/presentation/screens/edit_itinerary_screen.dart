import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_conflict_dialog.dart';
import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_guest_view.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/core/widgets/load_error_panel.dart';
import 'package:smarttravel_mobile/features/destination/presentation/providers/destination_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/data/repositories/itinerary_repository.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_repository_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/trip_failure.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/add_destination_bottom_sheet.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/edit_itinerary_activity_list.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/edit_itinerary_day_selector.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/edit_activity_dialog.dart';
import '../providers/itinerary_provider.dart';

part 'editor/edit_itinerary_save.dart';
part 'editor/edit_itinerary_view.dart';

class EditItineraryScreen extends ConsumerStatefulWidget {
  final int id;
  final ItineraryResponseModel? initialData;

  const EditItineraryScreen({
    super.key,
    required this.id,
    this.initialData,
  });

  @override
  ConsumerState<EditItineraryScreen> createState() => _EditItineraryScreenState();
}

class _EditItineraryScreenState extends ConsumerState<EditItineraryScreen> {
  bool _isLoading = true;
  bool _isSaving = false;
  bool _loadingCatalog = false;
  final _dirtyDays = <int>{};
  String? _errorMessage;
  ItineraryResponseModel? _itinerary;
  int _selectedDayIndex = 0;
  List<List<ItineraryItemModel>> _dayItems = [];

  @override
  void initState() {
    super.initState();
    if (!ref.read(authNotifierProvider).isAuthenticated) return;
    if (widget.initialData != null) {
      _itinerary = widget.initialData;
      _dayItems = widget.initialData!.days.map((d) => List<ItineraryItemModel>.from(d.items)).toList();
      _isLoading = false;
    } else {
      _loadItinerary();
    }
  }

  Future<void> _requestClose() async {
    if (_isSaving || _loadingCatalog) return;
    if (_dirtyDays.isEmpty) { Navigator.of(context).pop(); return; }
    final discard = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const AppText('Có thay đổi chưa lưu'),
        content: const AppText('Rời màn hình sẽ bỏ các thay đổi chưa lưu. Bạn muốn tiếp tục chỉnh sửa hay bỏ thay đổi?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const AppText('Tiếp tục chỉnh sửa')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const AppText('Bỏ thay đổi')),
        ],
      ),
    );
    if (discard == true && mounted) {
      setState(_dirtyDays.clear);
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) Navigator.of(context).pop();
      });
    }
  }

  Future<void> _loadItinerary() async {
    final token = ref.read(authNotifierProvider).token;
    setState(() {
      _errorMessage = null;
      _isLoading = true;
    });
    try {
      final repo = ref.read(itineraryRepositoryProvider);
      final data = await repo.getItineraryById(widget.id);
      if (mounted && ref.read(authNotifierProvider).token == token) {
        setState(() {
          if (data != null) {
            _itinerary = data;
            _dayItems = data.days.map((d) => List<ItineraryItemModel>.from(d.items)).toList();
          } else {
            _errorMessage = 'Không tìm thấy thông tin lịch trình';
          }
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted && ref.read(authNotifierProvider).token == token) {
        setState(() {
          _errorMessage = tripFailureText(e, 'Không tải được lịch trình. Hãy thử lại.');
          _isLoading = false;
        });
      }
    }
  }

  int _calculateDayCost(int idx) =>
      idx < _dayItems.length ? _dayItems[idx].fold(0, (sum, it) => sum + (it.estimatedCostVnd ?? 0)) : 0;

  void _reindexCurrentDay() {
    for (int i = 0; i < _dayItems[_selectedDayIndex].length; i++) {
      final it = _dayItems[_selectedDayIndex][i];
      _dayItems[_selectedDayIndex][i] = it.edited(
        sequence: i + 1, time: it.startTime, duration: it.durationMinutes, note: it.notes,
      );
    }
    _dirtyDays.add(_selectedDayIndex);
  }

  void _moveItem(int oldIndex, int newIndex) {
    if (newIndex < 0 || newIndex >= _dayItems[_selectedDayIndex].length) return;
    setState(() {
      final item = _dayItems[_selectedDayIndex].removeAt(oldIndex);
      _dayItems[_selectedDayIndex].insert(newIndex, item);
      _reindexCurrentDay();
    });
  }

  void _removeItem(int index) {
    final token = ref.read(authNotifierProvider).token;
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const AppText('Xóa hoạt động'),
        content: const AppText('Bạn có chắc chắn muốn xóa điểm đến này khỏi ngày?'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const AppText('Hủy', style: TextStyle(color: AppTheme.textMuted))),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppTheme.statusError),
            onPressed: () {
              Navigator.of(ctx).pop();
              if (!mounted || ref.read(authNotifierProvider).token != token) return;
              setState(() {
                _dayItems[_selectedDayIndex].removeAt(index);
                _reindexCurrentDay();
              });
            },
            child: const AppText('Xóa'),
          ),
        ],
      ),
    );
  }

  Future<void> _editItem(int index) async {
    final day = _selectedDayIndex;
    final token = ref.read(authNotifierProvider).token;
    final original = _dayItems[day][index];
    final item = await showDialog<ItineraryItemModel>(
      context: context,
      builder: (_) => EditActivityDialog(item: original),
    );
    if (item == null || !mounted || ref.read(authNotifierProvider).token != token) return;
    setState(() {
      _dayItems[day][index] = item;
      _dirtyDays.add(day);
    });
  }

  Future<void> _showDestinationSheet({int? replaceIndex}) async {
    if (_loadingCatalog || _isSaving) return;
    final token = ref.read(authNotifierProvider).token;
    final day = _selectedDayIndex;
    final travelers = _itinerary!.travelersCount;
    final previous = replaceIndex == null ? null : _dayItems[day][replaceIndex];
    setState(() => _loadingCatalog = true);
    try {
      final repository = ref.read(destinationRepositoryProvider);
      final excluded = _itinerary!.constraints
          .where((constraint) => constraint.type == 'EXCLUDED')
          .map((constraint) => constraint.destinationId).toSet();
      if (previous?.destination?.id != null) excluded.add(previous!.destination!.id!);
      await AddDestinationBottomSheet.show(
        context: context, dayNumber: day + 1, replacing: replaceIndex != null,
        excludedIds: excluded,
        loadPage: (search, page, cancelToken) => repository.getDestinationPage(
          search: search, page: page, cancelToken: cancelToken),
        onSelectDestination: (dest) {
          if (!mounted || ref.read(authNotifierProvider).token != token) return;
          setState(() {
            final items = _dayItems[day];
            final unitPrice = dest.priceMaxVnd ?? dest.priceMinVnd;
            final item = ItineraryItemModel(
              id: previous?.id, sequenceOrder: previous?.sequenceOrder ?? items.length + 1,
              startTime: previous?.startTime, notes: previous?.notes,
              estimatedCostVnd: unitPrice == null ? null : unitPrice * travelers,
              unitPriceVnd: unitPrice, upperPriceKnown: dest.priceMaxVnd != null,
              categoryCode: dest.categoryCode, destination: dest,
            );
            if (replaceIndex == null) {
              items.add(item);
            } else {
              items[replaceIndex] = item;
            }
            _dirtyDays.add(day);
          });
        },
      );
    } catch (_) {
      if (mounted && ref.read(authNotifierProvider).token == token) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: AppText('Không tải được địa điểm. Hãy thử lại.')),
        );
      }
    } finally {
      if (mounted && ref.read(authNotifierProvider).token == token) {
        setState(() => _loadingCatalog = false);
      }
    }
  }

  void _update(VoidCallback change) => setState(change);

  @override
  Widget build(BuildContext context) {
    ref.listen(authNotifierProvider.select((user) => user.token), (_, token) {
      setState(() {
        _itinerary = null;
        _dayItems = [];
        _dirtyDays.clear();
        _selectedDayIndex = 0;
        _errorMessage = null;
        _isLoading = token != null;
        _isSaving = false;
        _loadingCatalog = false;
      });
      if (token != null) _loadItinerary();
    });
    if (!ref.watch(authNotifierProvider).isAuthenticated) {
      return const Scaffold(body: ItineraryGuestView());
    }
    if (_isLoading) {
      return const Scaffold(
        backgroundColor: AppTheme.bgCanvas,
        body: Center(child: CircularProgressIndicator(valueColor: AlwaysStoppedAnimation<Color>(AppTheme.primaryBlue))),
      );
    }

    if (_errorMessage != null || _itinerary == null || _dayItems.isEmpty) {
      return Scaffold(
        backgroundColor: AppTheme.bgCanvas,
        appBar: AppBar(title: const AppText('Chỉnh sửa lịch trình')),
        body: _errorMessage == null
            ? const Center(child: AppText('Lịch trình chưa có ngày để chỉnh sửa'))
            : LoadErrorPanel(
                title: 'Không thể tải lịch trình',
                message: _errorMessage!,
                onRetry: _loadItinerary,
              ),
      );
    }

    return _buildEditor();
  }
}
