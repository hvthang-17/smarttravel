part of 'itinerary_repository.dart';

class _ItinerarySharingApi {
  _ItinerarySharingApi(this.dio, this._message);

  final Dio dio;
  final String Function(DioException, String) _message;

  Future<TripShareLink> change(int id, Options options,
      {bool rotate = false}) async {
    try {
      final response = await dio.request<Map<String, dynamic>>(
          '/itineraries/$id/share',
          options: options,
          queryParameters: {if (rotate) 'rotate': true});
      return TripShareLink.fromJson(
          response.data!['data'] as Map<String, dynamic>, dio.options.baseUrl);
    } on DioException catch (error) {
      throw TripFailure(_message(error, 'Không thể cập nhật liên kết chia sẻ. Hãy thử lại.'));
    }
  }

  Future<SharedTrip> read(String token) async {
    if (!RegExp(r'^(?:[0-9a-f]{16}|[0-9a-f]{32})$').hasMatch(token)) {
      throw const SharedTripUnavailable(expired: false);
    }
    try {
      final response =
          await dio.get<Map<String, dynamic>>('/itineraries/shared/$token');
      return SharedTrip.fromJson(
          response.data!['data'] as Map<String, dynamic>);
    } on DioException catch (error) {
      final status = error.response?.statusCode;
      if (status == 404 || status == 410) {
        throw SharedTripUnavailable(expired: status == 410);
      }
      throw Exception(
          _message(error, 'Không thể tải lịch trình được chia sẻ.'));
    }
  }
}
