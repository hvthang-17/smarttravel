import 'package:dio/dio.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/trip_failure.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/trip_management_models.dart';

part 'itinerary_sharing_api.dart';
part 'itinerary_generation_api.dart';

class ItineraryConflictException implements Exception {
  const ItineraryConflictException();
  @override
  String toString() => 'Lịch trình đã thay đổi trên máy chủ. Bản sửa của bạn vẫn được giữ.';
}

class GenerationRejected implements Exception {
  const GenerationRejected(this.message, this.status);
  final String message;
  final int? status;
  @override
  String toString() => message;
}

class ItineraryRepository {
  final Dio dio;
  final String? sessionToken;
  List<ItineraryResponseModel>? _savedTrips;
  static const detailCacheCapacity = 64;
  final _savedDetails = <int, ItineraryResponseModel>{};
  final _cachedTripReads = <int>{};
  final _tripPages = <(String, String, int), SavedTripPage>{};
  bool usedCachedList = false;

  ItineraryRepository(this.dio, {this.sessionToken});

  Options _privateOptions([String? method]) => Options(
    method: method,
    headers: {if (sessionToken != null) 'Authorization': 'Bearer $sessionToken'},
  );

  Future<SavedTripPage> getSavedPage(String search, String period, int page) async {
    final key = (search, period, page);
    try {
      final response = await dio.get<Map<String, dynamic>>('/itineraries/mine',
        options: _privateOptions(),
        queryParameters: {'search': search, 'period': period, 'page': page});
      final result = SavedTripPage.fromJson(response.data!['data'] as Map<String, dynamic>);
      _tripPages.remove(key);
      _tripPages[key] = result;
      if (_tripPages.length > 16) _tripPages.remove(_tripPages.keys.first);
      for (final trip in result.items) {
        _cacheDetail(trip);
      }
      return result;
    } on DioException catch (error) {
      final cached = _tripPages[key];
      if (_allowsOfflineFallback(error) && cached != null) {
        return SavedTripPage(cached.items, cached.hasNext, cached.total, cached: true);
      }
      if ([401, 403].contains(error.response?.statusCode)) _tripPages.clear();
      throw TripFailure.fromDio(error, 'Không tải được danh sách chuyến đi.');
    }
  }

  Future<ItineraryResponseModel> renameTrip(int id, String title) =>
      _changeTrip('PUT', '/itineraries/$id/title', data: {'title': title});

  Future<ItineraryResponseModel> copyTrip(int id) =>
      _changeTrip('POST', '/itineraries/$id/copy');

  Future<void> deleteTrip(int id) async {
    try {
      final response = await dio.delete<Map<String, dynamic>>('/itineraries/$id', options: _privateOptions());
      if (response.data?['success'] != true) throw StateError('Máy chủ chưa xác nhận đã xóa');
      _savedDetails.remove(id);
      _cachedTripReads.remove(id);
      _savedTrips = _savedTrips?.where((trip) => trip.id != id).toList();
      _tripPages.clear();
    } on DioException catch (error) {
      throw TripFailure.fromDio(error, 'Không xóa được chuyến đi. Hãy thử lại.');
    }
  }

  Future<ItineraryResponseModel> _changeTrip(String method, String path, {Object? data}) async {
    try {
      final response = await dio.request<Map<String, dynamic>>(path, data: data, options: _privateOptions(method));
      final body = response.data;
      if (body?['success'] != true) throw StateError('Máy chủ chưa xác nhận thay đổi');
      final trip = ItineraryResponseModel.fromJson(body!['data'] as Map<String, dynamic>);
      _rememberDetail(trip);
      _tripPages.clear();
      return trip;
    } on DioException catch (error) {
      throw TripFailure.fromDio(error, 'Không thể cập nhật lịch trình. Hãy thử lại.');
    }
  }

  String _message(DioException error, String fallback) =>
      TripFailure.fromDio(error, fallback).message;

  bool usedCachedTrip(int id) => _cachedTripReads.contains(id);

  static bool _allowsOfflineFallback(DioException error) =>
      (error.response?.statusCode ?? 0) >= 500 ||
      (error.response == null &&
          error.type != DioExceptionType.cancel &&
          error.type != DioExceptionType.badCertificate);

  void _cacheDetail(ItineraryResponseModel trip) {
    if (trip.status != 'SAVED') return;
    _savedDetails.remove(trip.id);
    _savedDetails[trip.id] = trip;
    if (_savedDetails.length > detailCacheCapacity) {
      _cachedTripReads.remove(_savedDetails.keys.first);
      _savedDetails.remove(_savedDetails.keys.first);
    }
  }

  ItineraryResponseModel? _cachedDetail(int id) {
    final trip = _savedDetails.remove(id);
    if (trip != null) _savedDetails[id] = trip;
    return trip;
  }

  void _rememberDetail(ItineraryResponseModel trip) {
    if (trip.status != 'SAVED') return;
    _cachedTripReads.remove(trip.id);
    _cacheDetail(trip);
    final trips = _savedTrips;
    if (trips == null) return;
    _savedTrips = List.unmodifiable(trips.any((saved) => saved.id == trip.id)
        ? trips.map((saved) => saved.id == trip.id ? trip : saved)
        : [trip, ...trips].take(detailCacheCapacity));
  }

  Future<SavedTripPage> getDraftPage(String token, int page) async {
    final response = await dio.get<Map<String, dynamic>>('/itineraries/drafts/page',
      options: Options(headers: {'Authorization': 'Bearer $token'}),
      queryParameters: {'page': page});
    final data = response.data?['data'];
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Không đọc được bản nháp');
    }
    return SavedTripPage.fromJson(data);
  }

  Future<({int total, int completed, int destinations})> getProfileStats() async {
    final response = await dio.get<Map<String, dynamic>>('/itineraries/stats', options: _privateOptions());
    final data = response.data?['data'] as Map<String, dynamic>;
    return (
      total: data['total'] as int,
      completed: data['completed'] as int,
      destinations: data['destinations'] as int,
    );
  }

  Future<ItineraryResponseModel> saveDraft(int id, String token) async {
    try {
      final response = await dio.put<Map<String, dynamic>>('/itineraries/$id/save',
        options: Options(headers: {'Authorization': 'Bearer $token'}));
      final item = response.data?['data'] as Map<String, dynamic>?;
      if (item == null || item['id'] != id || item['status'] != 'SAVED') {
        throw const FormatException('Máy chủ chưa xác nhận đã lưu lịch trình');
      }
      final trip = ItineraryResponseModel.fromJson(item);
      _rememberDetail(trip);
      _tripPages.clear();
      return trip;
    } on DioException catch (error) {
      throw TripFailure.fromDio(error, 'Không thể lưu lịch trình. Hãy thử lại.');
    }
  }

  Future<ItineraryResponseModel?> findGenerated(String key) =>
      _generation.find(key, _privateOptions());

  Future<ItineraryResponseModel> generateItinerary(ItineraryRequestModel request) =>
      _generation.generate(request, _privateOptions());

  late final _generation = _ItineraryGenerationApi(dio);

  Future<List<ItineraryResponseModel>> getMyItineraries() async {
    usedCachedList = false;
    try {
      final response = await dio.get<Map<String, dynamic>>('/itineraries');
      final responseData = response.data;
      if (responseData != null && responseData['data'] != null) {
        final list = responseData['data'] as List<dynamic>;
        final trips = list
            .map((item) => ItineraryResponseModel.fromJson(item as Map<String, dynamic>))
            .toList();
        _savedTrips = List.unmodifiable(trips.where((trip) => trip.status == 'SAVED').take(detailCacheCapacity));
        for (final trip in _savedTrips!) {
          _cacheDetail(trip);
        }
        return trips;
      }
      return [];
    } on DioException catch (e) {
      if (_allowsOfflineFallback(e) && _savedTrips != null) {
        usedCachedList = true;
        return _savedTrips!;
      }
      if ([401, 403].contains(e.response?.statusCode)) {
        _savedTrips = null;
        _savedDetails.clear();
        _cachedTripReads.clear();
      }
      throw TripFailure.fromDio(e, 'Không tải được danh sách chuyến đi.');
    } on FormatException {
      throw const TripFailure('Không đọc được danh sách chuyến đi. Hãy tải lại.');
    }
  }

  Future<ItineraryResponseModel?> getItineraryById(int id) async {
    _cachedTripReads.remove(id);
    try {
      final response = await dio.get<Map<String, dynamic>>('/itineraries/$id');
      final responseData = response.data;
      if (responseData != null && responseData['data'] != null) {
        final trip = ItineraryResponseModel.fromJson(
          responseData['data'] as Map<String, dynamic>,
        );
        _rememberDetail(trip);
        return trip;
      }
      return null;
    } on DioException catch (e) {
      final saved = _cachedDetail(id);
      if (_allowsOfflineFallback(e) && saved != null) {
        _cachedTripReads.add(id);
        return saved;
      }
      if ([401, 403, 404].contains(e.response?.statusCode)) {
        _savedDetails.remove(id);
        _savedTrips = _savedTrips?.where((trip) => trip.id != id).toList();
      }
      throw TripFailure.fromDio(e, 'Không tải được lịch trình. Hãy thử lại.');
    } on FormatException {
      throw const TripFailure('Không đọc được lịch trình. Hãy tải lại.');
    }
  }

  Future<ItineraryResponseModel> updateActivities(
      int id, UpdateActivitiesRequestModel request) async {
    try {
      final response = await dio.put<Map<String, dynamic>>(
        '/itineraries/$id/activities',
        data: request.toJson(),
        options: _privateOptions(),
      );
      final responseData = response.data;
      if (responseData != null && responseData['data'] != null) {
        final trip = ItineraryResponseModel.fromJson(
          responseData['data'] as Map<String, dynamic>,
        );
        _rememberDetail(trip);
        _tripPages.clear();
        return trip;
      }
      throw Exception('Không nhận được dữ liệu sau khi cập nhật');
    } on DioException catch (e) {
      final body = e.response?.data;
      final codes = body is Map ? body['errors'] : null;
      if (e.response?.statusCode == 409 &&
          (codes is! List || !codes.contains('ITINERARY_CONSTRAINT_CONFLICT'))) {
        throw const ItineraryConflictException();
      }
      if (codes is List && codes.contains('ITINERARY_CONSTRAINT_CONFLICT')) {
        throw const TripFailure('Bản sửa phải giữ điểm bắt buộc và bỏ điểm đã loại.');
      }
      throw TripFailure.fromDio(e, 'Chưa lưu được thay đổi. Bản sửa vẫn được giữ.');
    } on FormatException {
      throw const TripFailure('Chưa xác nhận được thay đổi. Hãy tải lại lịch trình.');
    }
  }

  Future<TripShareLink> shareStatus(int id) => _sharing.change(id, _privateOptions('GET'));
  Future<TripShareLink> shareItinerary(int id, {bool rotate = false}) =>
      _sharing.change(id, _privateOptions('POST'), rotate: rotate);
  Future<TripShareLink> revokeShare(int id) =>
      _sharing.change(id, _privateOptions('DELETE'));
  Future<SharedTrip> getSharedItinerary(String token) => _sharing.read(token);

  late final _sharing = _ItinerarySharingApi(dio, _message);
}
