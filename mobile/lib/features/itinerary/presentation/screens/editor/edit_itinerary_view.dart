part of '../edit_itinerary_screen.dart';

extension _EditItineraryView on _EditItineraryScreenState {
  Widget _buildEditor() {
    final days = _itinerary!.days;
    final currentItems = _dayItems[_selectedDayIndex];
    final dayCost = _calculateDayCost(_selectedDayIndex);

    return PopScope(
        canPop: _dirtyDays.isEmpty && !_isSaving && !_loadingCatalog,
        onPopInvokedWithResult: (didPop, result) {
          if (!didPop) _requestClose();
        },
        child: Scaffold(
          backgroundColor: AppTheme.bgCanvas,
          appBar: AppBar(
            backgroundColor: AppTheme.primarySurface,
            elevation: 0,
            leading: IconButton(
              tooltip: AppLanguage.text(context, 'Đóng'),
              icon: const Icon(Icons.close, color: AppTheme.textPrimary),
              onPressed: _isSaving ? null : _requestClose,
            ),
            title: Column(
              children: [
                const AppText(
                  'Chỉnh sửa Lịch trình',
                  style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.textPrimary),
                ),
                AppText(
                  '${_itinerary!.title} • ${_itinerary!.startDate} - ${_itinerary!.endDate}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style:
                      const TextStyle(fontSize: 11, color: AppTheme.textMuted),
                ),
              ],
            ),
            actions: [
              Padding(
                padding: const EdgeInsets.only(right: 14),
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: AppTheme.primaryBlue,
                    padding:
                        const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20)),
                  ),
                  onPressed: _isSaving || _loadingCatalog ? null : _saveChanges,
                  icon: _isSaving
                      ? const SizedBox(
                          width: 14,
                          height: 14,
                          child: CircularProgressIndicator(
                              strokeWidth: 2, color: Colors.white))
                      : const Icon(Icons.check, size: 16),
                  label: AppText(_isSaving ? 'Đang tính…' : 'Lưu thay đổi',
                      style: const TextStyle(
                          fontSize: 13, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
          body: Column(
            children: [
              if (_isSaving) const LinearProgressIndicator(),
              EditItineraryDaySelector(
                days: days,
                selectedDayIndex: _selectedDayIndex,
                onSelectDay: (idx) => _update(() => _selectedDayIndex = idx),
              ),
              Expanded(
                child: AbsorbPointer(
                  absorbing: _isSaving || _loadingCatalog,
                  child: EditItineraryActivityList(
                    selectedDayIndex: _selectedDayIndex,
                    currentItems: currentItems,
                    dayCost: dayCost,
                    onMoveItem: _moveItem,
                    onRemoveItem: _removeItem,
                    onAddDestination: _showDestinationSheet,
                    onEditItem: _editItem,
                    onReplaceItem: (index) =>
                        _showDestinationSheet(replaceIndex: index),
                    saving: _isSaving,
                    savedDayCost: days[_selectedDayIndex].dayCostVnd,
                  ),
                ),
              ),
            ],
          ),
        ));
  }
}
