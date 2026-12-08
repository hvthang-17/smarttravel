part of '../trip_wizard_screen.dart';

extension _WizardSteps on _TripWizardScreenState {
  Widget _buildCurrentStep(AsyncValue<List<String>> categories) {
    switch (_currentStep) {
      case 1:
        return WizardStep1Duration(
          selectedDays: _selectedDays,
          startDate: _startDate,
          onDaysChanged: _onDaysChanged,
          onDateChanged: (d) => _edit(() => _startDate = d),
        );
      case 2:
        return WizardStep2Budget(
          budgetVnd: _budgetVnd,
          budgetController: _budgetController,
          travelersCount: _travelersCount,
          onBudgetChanged: (b) => _edit(() => _budgetVnd = b),
          onTravelersChanged: (c) => _edit(() => _travelersCount = c),
        );
      case 3:
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          WizardStep3Preferences(
            selectedCategories: _selectedCategories,
            availableCategories: categories,
            selectedPace: _selectedPace,
            onCategoriesChanged: (cats) =>
                _edit(() => _selectedCategories = cats),
            onPaceChanged: (p) => _edit(() => _selectedPace = p),
          ),
          const SizedBox(height: 20),
          WizardFavorites(
              selected: _favoriteIds,
              excluded: _excluded.keys.toSet(),
              capacity: _capacity,
              onChange: (ids) => _edit(() => _favoriteIds = ids)),
          const SizedBox(height: 20),
          WizardConstraints(
            requiredPoints: _required.values.toList(),
            excludedPoints: _excluded.values.toList(),
            favoriteIds: _favoriteIds,
            onPick: (required, point) => _edit(
                () => (required ? _required : _excluded)[point.id!] = point),
            onRemove: (required, id) =>
                _edit(() => (required ? _required : _excluded).remove(id)),
          ),
        ]);
      case 4:
        return WizardStep4Details(
          titleController: _titleController,
          startingPointController: _startingPointController,
          latitudeController: _latitude,
          longitudeController: _longitude,
          selectedTransport: _selectedTransport,
          onTransportChanged: (t) => _edit(() => _selectedTransport = t),
          totalDays: _selectedDays,
          travelersCount: _travelersCount,
          budgetVnd: _budgetVnd,
          pace: _selectedPace,
        );
      default:
        return const SizedBox();
    }
  }

  Widget _buildBottomBar() {
    final isLastStep = _currentStep == 4;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: Color(0xFFE2E8F0))),
      ),
      child: SizedBox(
        width: double.infinity,
        height: isLastStep ? 52 : 48,
        child: FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor:
                isLastStep ? AppTheme.secondaryCoral : AppTheme.primaryBlue,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
            ),
          ),
          onPressed: _submitting ? null : _nextStep,
          child: AppText(
            _submitting
                ? 'Đang tạo bản nháp…'
                : isLastStep && _pendingRecovered
                    ? 'Kiểm tra kết quả'
                    : isLastStep
                    ? 'Tạo bản nháp'
                    : 'Tiếp tục',
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: Colors.white,
            ),
          ),
        ),
      ),
    );
  }
}
