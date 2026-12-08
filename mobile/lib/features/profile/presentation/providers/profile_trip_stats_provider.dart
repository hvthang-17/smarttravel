import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_repository_provider.dart';

final profileTripStatsProvider = FutureProvider.autoDispose<
    ({int total, int completed, int destinations})>((ref) {
  final token = ref.watch(authNotifierProvider.select((user) => user.token));
  ref.watch(tripListsRevisionProvider);
  if (token == null) return (total: 0, completed: 0, destinations: 0);
  return ref.watch(itineraryRepositoryProvider).getProfileStats();
});
