import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import '../providers/itinerary_provider.dart';
import '../widgets/itinerary/itinerary_guest_view.dart';
import '../widgets/itinerary/trip_actions.dart';

class TripDraftsScreen extends ConsumerStatefulWidget {
  const TripDraftsScreen({super.key});

  @override
  ConsumerState<TripDraftsScreen> createState() => _TripDraftsScreenState();
}

class _TripDraftsScreenState extends ConsumerState<TripDraftsScreen> {
  int _page = 0;

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(authNotifierProvider.select((user) => user.token));
    ref.listen(authNotifierProvider.select((user) => user.token), (_, __) {
      if (_page != 0) setState(() => _page = 0);
    });
    return Scaffold(
      appBar: AppBar(title: const AppText('Bản nháp')),
      body: session == null ? const ItineraryGuestView() : _drafts(),
    );
  }

  Widget _drafts() {
    final provider = tripDraftsProvider(_page);
    return ref.watch(provider).when(
      skipLoadingOnReload: false,
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (_, __) => Center(child: TextButton(
        onPressed: () => ref.invalidate(provider),
        child: const AppText('Không tải được bản nháp. Thử lại'),
      )),
      data: (page) => RefreshIndicator(
        onRefresh: () => ref.refresh(provider.future),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          children: [
            if (page.items.isEmpty)
              AppText(_page == 0 ? 'Bạn chưa có bản nháp.' : 'Trang này không còn bản nháp.'),
            for (final trip in page.items)
              ListTile(
                leading: const Icon(Icons.edit_note),
                title: Text(trip.title),
                subtitle: AppText('${trip.startDate} · ${trip.totalDays} ngày'),
                trailing: TripActions(key: ValueKey(trip.id), trip: trip),
                onTap: () => ref.context.push('/itineraries/${trip.id}'),
              ),
            if (_page > 0 || page.hasNext)
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                children: [
                  TextButton(
                    onPressed: _page > 0 ? () => setState(() => _page--) : null,
                    child: const AppText('Trang trước'),
                  ),
                  TextButton(
                    onPressed: page.hasNext ? () => setState(() => _page++) : null,
                    child: const AppText('Trang sau'),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
