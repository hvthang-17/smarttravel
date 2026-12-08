import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/data/repositories/itinerary_repository.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/providers/itinerary_repository_provider.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/trip_failure.dart';
import 'package:smarttravel_mobile/features/auth/presentation/providers/auth_provider.dart';

import '../../data/models/trip_management_models.dart';

final tripListsRevisionProvider = StateProvider<int>((ref) => 0);

final tripDraftsProvider = FutureProvider.autoDispose.family<SavedTripPage, int>((ref, page) async {
  final token = ref.watch(authNotifierProvider.select((user) => user.token));
  ref.watch(tripListsRevisionProvider);
  if (token == null) return const SavedTripPage([], false, 0);
  return ref.watch(itineraryRepositoryProvider).getDraftPage(token, page);
});

class ItineraryState {
  final bool isLoading;
  final ItineraryResponseModel? generatedItinerary;
  final String? errorMessage;
  final int? errorStatus;

  const ItineraryState({
    this.isLoading = false,
    this.generatedItinerary,
    this.errorMessage,
    this.errorStatus,
  });

  ItineraryState copyWith({
    bool? isLoading,
    ItineraryResponseModel? generatedItinerary,
    String? errorMessage,
    int? errorStatus,
  }) {
    return ItineraryState(
      isLoading: isLoading ?? this.isLoading,
      generatedItinerary: generatedItinerary ?? this.generatedItinerary,
      errorMessage: errorMessage,
      errorStatus: errorStatus,
    );
  }
}

final itineraryNotifierProvider =
    StateNotifierProvider<ItineraryNotifier, ItineraryState>((ref) {
  ref.watch(authNotifierProvider.select((user) => user.token));
  return ItineraryNotifier(ref.read(itineraryRepositoryProvider));
});

class ItineraryNotifier extends StateNotifier<ItineraryState> {
  final ItineraryRepository _repository;

  ItineraryNotifier(this._repository) : super(const ItineraryState());

  Future<ItineraryResponseModel?> generateItinerary(ItineraryRequestModel request) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final result = await _repository.generateItinerary(request);
      if (!mounted) return null;
      state = state.copyWith(isLoading: false, generatedItinerary: result);
      return result;
    } catch (e) {
      if (!mounted) return null;
      final msg = e is GenerationRejected ? e.message : tripFailureText(e, 'Chưa xác nhận được kết quả. Hãy kiểm tra kết quả chuyến đi.');
      state = state.copyWith(isLoading: false, errorMessage: msg, errorStatus: e is GenerationRejected ? e.status : null);
      return null;
    }
  }

  void reset() {
    state = const ItineraryState();
  }
}
