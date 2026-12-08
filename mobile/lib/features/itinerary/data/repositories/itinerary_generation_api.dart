part of 'itinerary_repository.dart';

class _ItineraryGenerationApi {
  _ItineraryGenerationApi(this.dio);

  final Dio dio;

  Future<ItineraryResponseModel?> find(String key, Options options) async {
    try {
      final response = await dio.get<Map<String, dynamic>>(
          '/itineraries/generation/$key',
          options: options);
      return ItineraryResponseModel.fromJson(
          response.data!['data'] as Map<String, dynamic>);
    } on DioException catch (error) {
      if (error.response?.statusCode == 404) return null;
      rethrow;
    }
  }

  Future<ItineraryResponseModel> generate(
      ItineraryRequestModel request, Options options) async {
    try {
      final response = await dio.post<Map<String, dynamic>>(
        '/itineraries/generate',
        options: options,
        data: request.toJson(),
      );

      final responseData = response.data;
      if (responseData != null && responseData['data'] != null) {
        return ItineraryResponseModel.fromJson(
          responseData['data'] as Map<String, dynamic>,
        );
      }
      throw Exception('Không nhận được dữ liệu lịch trình từ máy chủ');
    } on DioException catch (error) {
      final status = error.response?.statusCode;
      final failure = status == 409
          ? const TripFailure('Kiểm tra các điểm đã chọn hoặc tìm kết quả chuyến đi đang chờ.')
          : TripFailure.fromDio(error, 'Chưa xác nhận được kết quả. Hãy kiểm tra kết quả chuyến đi.');
      throw GenerationRejected(failure.message, status);
    } on FormatException {
      throw const TripFailure('Chưa xác nhận được kết quả. Hãy kiểm tra kết quả chuyến đi.');
    }
  }
}
