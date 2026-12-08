import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:flutter/material.dart';
import '../providers/itinerary_provider.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/core/widgets/load_error_panel.dart';
import 'package:smarttravel_mobile/features/auth/data/models/user_model.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_repository_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/trip_failure.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_guest_view.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/my_trip_card.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/my_trips_empty_state.dart';

class MyTripsScreen extends ConsumerStatefulWidget {
  const MyTripsScreen({super.key});

  @override
  ConsumerState<MyTripsScreen> createState() => _MyTripsScreenState();
}

class _MyTripsScreenState extends ConsumerState<MyTripsScreen> {
  bool _isLoading = true;
  bool _offline = false;
  bool _more = false;
  int _total = 0;
  int _page = 0;
  int _request = 0;
  String _period = 'ALL';
  String _query = '';
  final _search = TextEditingController();
  String? _errorMessage;
  List<ItineraryResponseModel> _trips = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final auth = ref.read(authNotifierProvider);
      if (auth.isAuthenticated) {
        _loadTrips();
      } else {
        if (mounted) {
          setState(() {
            _isLoading = false;
          });
        }
      }
    });
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _loadTrips({bool append = false}) async {
    final token = ref.read(authNotifierProvider).token;
    if (token == null || (append && (_isLoading || !_more))) return;
    final request = ++_request;
    final page = append ? _page + 1 : 0;
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final repo = ref.read(itineraryRepositoryProvider);
      final result = await repo.getSavedPage(_query, _period, page);
      if (mounted && request == _request && ref.read(authNotifierProvider).token == token) {
        setState(() {
          _trips = append
              ? {...{for (final trip in _trips) trip.id: trip},
                ...{for (final trip in result.items) trip.id: trip}}.values.toList()
              : result.items;
          _page = page;
          _more = result.hasNext;
          _total = result.total;
          _offline = result.cached || (append && _offline);
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted && request == _request && ref.read(authNotifierProvider).token == token) {
        setState(() {
          _errorMessage = tripFailureText(e, 'Không tải được danh sách chuyến đi. Hãy thử lại.');
          _isLoading = false;
        });
      }
    }
  }

  void _searchTrips(String value) {
    setState(() {
      _query = value.trim();
      _trips = [];
      _more = false;
    });
    _loadTrips();
  }

  @override
  Widget build(BuildContext context) {
    final userState = ref.watch(authNotifierProvider);
    ref.listen(tripListsRevisionProvider, (_, __) {
      if (ref.read(authNotifierProvider).isAuthenticated) _loadTrips();
    });

    ref.listen<UserState>(authNotifierProvider, (previous, next) {
      if (previous?.token == next.token) return;
      _request++;
      _search.clear();
      setState(() {
        _trips = [];
        _query = '';
        _period = 'ALL';
        _total = 0;
        _more = false;
        _offline = false;
        _errorMessage = null;
        _isLoading = next.isAuthenticated;
      });
      if (next.isAuthenticated) _loadTrips();
    });

    if (!userState.isAuthenticated) {
      return Scaffold(
        backgroundColor: AppTheme.bgCanvas,
        appBar: AppBar(
          backgroundColor: AppTheme.primarySurface,
          elevation: 0,
          title: const AppText(
            'Lịch Trình',
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
          ),
        ),
        body: const ItineraryGuestView(),
      );
    }

    return Scaffold(
      backgroundColor: AppTheme.bgCanvas,
      appBar: AppBar(
        backgroundColor: AppTheme.primarySurface,
        elevation: 0,
        title: const AppText(
          'Lịch Trình',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
        ),
        actions: [
          IconButton(
            tooltip: AppLanguage.text(context, 'Mở bản nháp'),
            icon: const Icon(Icons.edit_note),
            onPressed: () => context.push('/trip-drafts'),
          ),
          IconButton(
            tooltip: AppLanguage.text(context, 'Hồ sơ'),
            icon: const Icon(Icons.person_outline),
            onPressed: () => context.push('/profile'),
          ),
        ],
      ),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 4),
          child: TextField(
            controller: _search,
            textInputAction: TextInputAction.search,
            maxLength: 255,
            onSubmitted: _searchTrips,
            decoration: InputDecoration(label: const AppText('Tìm theo tên chuyến đi'), counterText: '',
              prefixIcon: IconButton(tooltip: AppLanguage.text(context, 'Tìm kiếm'), icon: const Icon(Icons.search),
                onPressed: () => _searchTrips(_search.text)),
              suffixIcon: IconButton(tooltip: AppLanguage.text(context, 'Xóa tìm kiếm'), icon: const Icon(Icons.clear),
                onPressed: () { _search.clear(); _searchTrips(''); })),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
          child: Material(
            color: AppTheme.primarySurface,
            borderRadius: BorderRadius.circular(14),
            child: Padding(
              padding: const EdgeInsets.all(4),
              child: IntrinsicHeight(
                child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  for (final (period, label) in [('ALL', 'Tất cả'), ('UPCOMING', 'Sắp tới'), ('HISTORY', 'Lịch sử')])
                    Expanded(
                      child: Semantics(
                        selected: _period == period,
                        child: TextButton(
                          style: TextButton.styleFrom(
                            minimumSize: const Size(0, 48),
                            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
                            backgroundColor: _period == period ? AppTheme.seaDeep : Colors.transparent,
                            foregroundColor: _period == period ? Colors.white : AppTheme.seaDeep,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () {
                            if (_period == period) return;
                            setState(() => _period = period);
                            _searchTrips(_query);
                          },
                          child: AppText(label, textAlign: TextAlign.center,
                            semanticsLabel: period == 'UPCOMING' ? 'Hiện tại / sắp tới' : null),
                        ),
                      ),
                    ),
                ]),
              ),
            ),
          ),
        ),
        if (_isLoading) const LinearProgressIndicator(),
        Expanded(child: _errorMessage != null && _trips.isEmpty
              ? _buildErrorView()
              : RefreshIndicator(
                  onRefresh: () => _loadTrips(),
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                    children: [
                      if (_offline)
                        const ListTile(dense: true, leading: Icon(Icons.cloud_off),
                          title: AppText('Đang xem danh sách tải gần nhất')),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const AppText(
                                'Lịch trình của tôi',
                                style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                              ),
                              const SizedBox(height: 2),
                              AppText(
                                '$_total chuyến đi',
                                style: const TextStyle(fontSize: 13, color: AppTheme.textMuted),
                              ),
                            ],
                          )),
                          const SizedBox(width: 12),
                          FilledButton.icon(
                            style: FilledButton.styleFrom(
                              backgroundColor: AppTheme.primaryBlue,
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                            ),
                            onPressed: () => context.push('/trip-wizard'),
                            icon: const Icon(Icons.add, size: 16),
                            label: const AppText('Tạo mới', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      if (_trips.isEmpty && !_isLoading)
                        if (_period == 'ALL' && _query.isEmpty) const MyTripsEmptyState()
                        else const Padding(padding: EdgeInsets.symmetric(vertical: 24),
                          child: AppText('Không có chuyến đi phù hợp.'))
                      else
                        for (final trip in _trips) MyTripCard(key: ValueKey(trip.id), trip: trip),
                      if (_errorMessage != null)
                        AppText(_errorMessage!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                      if (_more)
                        OutlinedButton(onPressed: _isLoading ? null : () => _loadTrips(append: true),
                          child: const AppText('Tải thêm chuyến đi')),
                      const SizedBox(height: 32),
                    ],
                  ),
                )),
      ]),
    );
  }

  Widget _buildErrorView() => LoadErrorPanel(
    title: 'Không thể tải lịch trình',
    message: _errorMessage ?? 'Kiểm tra kết nối rồi thử tải lại.',
    onRetry: _loadTrips,
  );
}
