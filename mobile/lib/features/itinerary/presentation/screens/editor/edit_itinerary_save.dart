part of '../edit_itinerary_screen.dart';

extension _EditItinerarySave on _EditItineraryScreenState {
  Future<void> _saveChanges() async {
    if (_itinerary == null || _isSaving || _loadingCatalog) return;
    final token = ref.read(authNotifierProvider).token;
    _update(() => _isSaving = true);

    try {
      final daysPayload = <DayUpdateModel>[];
      for (final i in _dirtyDays.toList()..sort()) {
        final originalDay = _itinerary!.days[i];
        final items = _dayItems[i];
        final itemUpdates = items
            .map((it) => ItemUpdateModel(
                  id: it.id,
                  destinationId: it.destination?.id,
                  sequenceOrder: it.sequenceOrder,
                  startTime: it.startTime,
                  sendStartTime: true,
                  durationMinutes: it.durationMinutes,
                  sendDuration: true,
                  notes: it.notes,
                ))
            .toList();

        daysPayload.add(DayUpdateModel(
            dayId: originalDay.id > 0 ? originalDay.id : null,
            dayNumber: originalDay.dayNumber,
            items: itemUpdates));
      }

      final repo = ref.read(itineraryRepositoryProvider);
      final updated = await repo.updateActivities(
          widget.id,
          UpdateActivitiesRequestModel(
            days: daysPayload,
            version: _itinerary!.version,
            recalculateAll: daysPayload.isEmpty,
          ));

      if (mounted && ref.read(authNotifierProvider).token == token) {
        _update(() => _isSaving = false);
        ref.read(tripListsRevisionProvider.notifier).state++;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: AppText('Đã cập nhật lịch trình thành công!'),
              backgroundColor: AppTheme.statusSuccess),
        );
        _update(_dirtyDays.clear);
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) Navigator.of(context).pop(updated);
        });
      }
    } on ItineraryConflictException {
      if (mounted && ref.read(authNotifierProvider).token == token) {
        _update(() => _isSaving = false);
        await _showConflict();
      }
    } catch (e) {
      if (mounted && ref.read(authNotifierProvider).token == token) {
        _update(() => _isSaving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: AppText(tripFailureText(e, 'Chưa lưu được thay đổi. Bản sửa vẫn được giữ.')),
              backgroundColor: AppTheme.statusError),
        );
      }
    }
  }

  Future<void> _showConflict() async {
    final token = ref.read(authNotifierProvider).token;
    final latest = await resolveItineraryConflict(context, () async {
      final repo = ref.read(itineraryRepositoryProvider);
      final latest = await repo.getItineraryById(widget.id);
      if (repo.usedCachedTrip(widget.id)) {
        throw StateError('Chưa tải được bản mới từ máy chủ');
      }
      return latest;
    });
    if (latest != null &&
        mounted &&
        ref.read(authNotifierProvider).token == token) {
      _update(() {
        _itinerary = latest;
        _selectedDayIndex = 0;
        _dirtyDays.clear();
        _dayItems = latest.days
            .map((day) => List<ItineraryItemModel>.from(day.items))
            .toList();
      });
    }
  }
}
