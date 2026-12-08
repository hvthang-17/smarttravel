import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'dart:convert';
import 'dart:async';
import 'package:smarttravel_mobile/core/storage/wizard_draft_store.dart';
import 'dart:math';
import 'package:smarttravel_mobile/features/destination/data/models/destination_model.dart';
import '../../data/models/trip_dates.dart';
import '../widgets/wizard/wizard_constraints.dart';
import 'package:smarttravel_mobile/features/destination/presentation/providers/favorite_provider.dart';
import '../widgets/wizard/wizard_favorites.dart';
import 'package:smarttravel_mobile/features/auth/data/repositories/auth_repository.dart';
import 'package:smarttravel_mobile/features/auth/data/models/traveler_profile.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_repository_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/wizard/wizard_step_1_duration.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/wizard/wizard_step_2_budget.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/wizard/wizard_step_3_preferences.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/wizard/wizard_step_4_details.dart';

part 'wizard/trip_wizard_persistence.dart';
part 'wizard/trip_wizard_submission.dart';
part 'wizard/trip_wizard_steps.dart';
part 'wizard/trip_wizard_recovery_widgets.dart';

class TripWizardScreen extends ConsumerStatefulWidget {
  const TripWizardScreen({super.key, this.initialFavoriteId});

  final int? initialFavoriteId;

  @override
  ConsumerState<TripWizardScreen> createState() => _TripWizardScreenState();
}

class _TripWizardScreenState extends ConsumerState<TripWizardScreen> with WidgetsBindingObserver {
  int _currentStep = 1;

  // Step 1: Duration
  int _selectedDays = 3;
  DateTime _startDate = planningToday().add(const Duration(days: 1));

  // Step 2: Budget & Travelers
  int _budgetVnd = 5000000;
  int _travelersCount = 2;

  // Step 3: Preferences
  Set<String> _selectedCategories = <String>{};
  String _selectedPace = 'balanced';
  Set<int> _favoriteIds = {};
  final _required = <int, DestinationModel>{};
  final _excluded = <int, DestinationModel>{};
  late final WizardDraftStore _draftStore;
  late final AuthNotifier _session;
  int? _ownerId;
  String? _ownerToken;
  Timer? _saveTimer;
  bool _loadingDraft = true;
  Map<String, dynamic>? _savedDraft;
  Map<String, dynamic>? _pendingRequest;
  DateTime? _pendingAt;
  bool _pendingRecovered = false;
  bool _checkingPending = false;
  int? _resolvedTripId;
  String? _draftNotice;

  void _edit(VoidCallback action) => setState(action);
  void _draftUpdate(VoidCallback action) { if (mounted) super.setState(action); }
  @override
  void setState(VoidCallback fn) {
    super.setState(fn);
    _scheduleDraft();
  }
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) unawaited(_persistQuietly());
  }
  final _latitude = TextEditingController();
  final _longitude = TextEditingController();
  late final TextEditingController _budgetController;
  bool _submitting = false;
  String? _generationError;
  bool _hasAdvanced = false;
  int get _capacity => min(28, _selectedDays * (switch (_selectedPace) {
    'relaxed' => 5, 'packed' => 7, _ => 6,
  }));

  // Step 4: Details
  late final TextEditingController _titleController;
  late final TextEditingController _startingPointController;
  String _selectedTransport = 'motorbike';

  @override
  void initState() {
    super.initState();
    _titleController = TextEditingController(text: 'Chuyến đi Đà Nẵng 3 ngày 2 đêm');
    _startingPointController = TextEditingController();
    final initialFavorite = widget.initialFavoriteId;
    if (initialFavorite != null && initialFavorite > 0) _favoriteIds.add(initialFavorite);
    _budgetController = TextEditingController();
    _applyProfile(ref.read(authNotifierProvider).travelerProfile);
    _draftStore = ref.read(wizardDraftStoreProvider);
    _session = ref.read(authNotifierProvider.notifier);
    for (final controller in [_titleController, _startingPointController, _budgetController, _latitude, _longitude]) {
      controller.addListener(_scheduleDraft);
    }
    WidgetsBinding.instance.addObserver(this);
    final account = ref.read(authNotifierProvider);
    _ownerId = account.id; _ownerToken = account.token;
    unawaited(_loadDraft());
    ref.listenManual(authNotifierProvider.select((user) => (user.id, user.token)), (_, next) {
      if (next != (_ownerId, _ownerToken)) _changeSession(next.$1, next.$2);
    });
  }

  void _applyProfile(TravelerProfile? profile) {
    _selectedCategories = profile?.preferredCategories.toSet() ?? {};
    _selectedPace = profile?.defaultPace ?? 'balanced';
    _budgetVnd = profile?.defaultBudgetVnd ?? 5000000;
    _selectedTransport = profile?.defaultTransport ?? 'motorbike';
    _budgetController.text = _budgetVnd.toString();
  }

  @override
  void dispose() {
    _saveTimer?.cancel();
    unawaited(_persistQuietly());
    WidgetsBinding.instance.removeObserver(this);
    _titleController.dispose();
    _startingPointController.dispose();
    _budgetController.dispose();
    _latitude.dispose();
    _longitude.dispose();
    super.dispose();
  }

  void _onDaysChanged(int days) {
    setState(() {
      _selectedDays = days;
      final nights = days > 1 ? '${days - 1} đêm' : '';
      final durationStr = nights.isNotEmpty ? '$days ngày $nights' : '1 ngày';
      _titleController.text = 'Chuyến đi Đà Nẵng $durationStr';
    });
  }

  void _nextStep() {
    if (_submitting) return;
    if (_currentStep == 1 && !_validDates()) return;
    if (_currentStep == 2 && _budgetVnd <= 0) {
      _feedback('Nhập ngân sách lớn hơn 0.');
      return;
    }
    if (_currentStep < 4) {
      _hasAdvanced = true;
      setState(() => _currentStep++);
      if (_currentStep == 3) ref.read(favoritesProvider.notifier).reload();
    } else {
      _submitWizard();
    }
  }

  void _previousStep() {
    if (_currentStep > 1) {
      setState(() => _currentStep--);
    } else {
      if (context.canPop()) context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(authNotifierProvider.select((user) => user.travelerProfile), (_, profile) {
      if (!_loadingDraft && _savedDraft == null && !_hasAdvanced) setState(() => _applyProfile(profile));
    });
    if (_loadingDraft || _savedDraft != null) return _draftRecoveryScreen();
    final categories = ref.watch(profileCategoriesProvider);
    final progress = _currentStep / 4.0;

    return Scaffold(
      backgroundColor: AppTheme.bgCanvas,
      appBar: AppBar(
        backgroundColor: AppTheme.primarySurface,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Color(0xFF0F172A)),
          onPressed: _submitting ? null : _previousStep,
        ),
        title: AppText(
          'Bước $_currentStep / 4',
          style: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w500,
            color: Color(0xFF475569),
          ),
        ),
        centerTitle: true,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(4),
          child: LinearProgressIndicator(
            value: progress,
            backgroundColor: const Color(0xFFE2E8F0),
            valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF0077B6)),
            minHeight: 4,
          ),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            if (_draftNotice != null || _pendingRequest != null) _draftStatusBanner(),
            Expanded(
              child: SingleChildScrollView(
                key: ValueKey(_currentStep),
                padding: const EdgeInsets.all(16),
                child: _buildCurrentStep(categories),
              ),
            ),
            if (_currentStep == 4 && _generationError != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                child: Semantics(
                  liveRegion: true,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 120),
                    child: SingleChildScrollView(child: AppText(
                      _generationError!,
                      style: TextStyle(color: Theme.of(context).colorScheme.error),
                    )),
                  ),
                ),
              ),
            _buildBottomBar(),
          ],
        ),
      ),
    );
  }


}
