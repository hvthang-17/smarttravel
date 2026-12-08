import 'package:dio/dio.dart';
import 'package:smarttravel_mobile/core/network/api_client.dart';
import 'package:smarttravel_mobile/features/destination/data/models/destination_model.dart';
import 'package:smarttravel_mobile/core/utils/destination_categories.dart';
import '../models/discovery_models.dart';

class DestinationRepository {
  final ApiClient apiClient;

  DestinationRepository(this.apiClient);

  Future<DiscoveryPage> discover(DiscoveryQuery query) async {
    final response = await apiClient.dio.get<Map<String, dynamic>>('/destinations/discover', queryParameters: {
      if (query.search.isNotEmpty) 'search': query.search,
      if (query.category != null) 'category': query.category,
      if (query.minPrice != null) 'minPriceVnd': query.minPrice,
      if (query.maxPrice != null) 'maxPriceVnd': query.maxPrice,
      'page': query.page,
    });
    final data = response.data!['data'] as Map<String, dynamic>;
    return DiscoveryPage(_destinations(data['items']), data['hasNext'] == true);
  }

  Future<List<DestinationCategory>> categories() async {
    final response = await apiClient.dio.get<Map<String, dynamic>>('/categories', queryParameters: {'status': 'ACTIVE'});
    final rows = response.data!['data'] as List<dynamic>;
    return rows.whereType<Map<String, dynamic>>()
        .where((row) => row['status'] == 'ACTIVE' && destinationCategoryLabels.containsKey(row['code']))
        .map((row) => DestinationCategory(row['code'] as String, row['name'] as String, row['nameEn'] as String?))
        .toList();
  }

  Future<List<DestinationModel>> getFavorites(String token) async {
    final response = await apiClient.dio.get<Map<String, dynamic>>('/favorites', options: _session(token));
    return _destinations(response.data!['data']);
  }

  Future<DestinationModel> addFavorite(int id, String token) async {
    try {
      final response = await apiClient.dio.put<Map<String, dynamic>>('/favorites/$id', options: _session(token));
      return DestinationModel.fromJson(response.data!['data'] as Map<String, dynamic>);
    } on DioException catch (error) {
      throw Exception(_message(error, 'Không thể lưu địa điểm'));
    }
  }

  Future<void> removeFavorite(int id, String token) async {
    try {
      await apiClient.dio.delete<Map<String, dynamic>>('/favorites/$id', options: _session(token));
    } on DioException catch (error) {
      throw Exception(_message(error, 'Không thể bỏ lưu địa điểm'));
    }
  }

  Options _session(String token) => Options(headers: {'Authorization': 'Bearer $token'});

  List<DestinationModel> _destinations(Object? items) => (items as List<dynamic>)
      .map((item) => DestinationModel.fromJson(item as Map<String, dynamic>)).toList();

  String _message(DioException error, String fallback) {
    final body = error.response?.data;
    return body is Map && body['message'] is String ? body['message'] as String : fallback;
  }

  Future<List<DestinationModel>> getDestinations({String? category}) async {
    final items = <int, DestinationModel>{};
    var page = 0;
    while (true) {
      final response = await apiClient.dio.get<Map<String, dynamic>>(
        '/destinations/discover',
        queryParameters: {
          if (category != null && category.isNotEmpty && category != 'Tất cả')
            'category': category,
          'page': page,
          'size': 100,
        },
      );
      final data = response.data?['data'];
      if (response.data?['success'] != true || data is! Map<String, dynamic> ||
          data['items'] is! List || data['hasNext'] is! bool) {
        throw const FormatException('Không đọc được danh sách địa điểm');
      }
      final batch = _destinations(data['items']);
      final previousCount = items.length;
      for (final destination in batch) {
        final id = destination.id;
        if (id == null || id <= 0) {
          throw const FormatException('Địa điểm thiếu định danh hợp lệ');
        }
        items[id] = destination;
      }
      if (data['hasNext'] == false) return items.values.toList();
      if (items.length == previousCount) {
        throw const FormatException('Trang địa điểm tiếp theo không hợp lệ');
      }
      page++;
    }
  }

  Future<DiscoveryPage> getDestinationPage({String search = '', int page = 0, CancelToken? cancelToken}) async {
    final response = await apiClient.dio.get<Map<String, dynamic>>('/destinations/discover',
      queryParameters: {'search': search.trim(), 'page': page, 'size': 24}, cancelToken: cancelToken);
    final data = response.data?['data'];
    if (response.data?['success'] != true || data is! Map<String, dynamic> ||
        data['items'] is! List || data['hasNext'] is! bool) {
      throw const FormatException('Không đọc được danh sách địa điểm');
    }
    return DiscoveryPage(_destinations(data['items']), data['hasNext'] as bool);
  }

  Future<DestinationModel?> getDestinationById(int id) async {
    try {
      final response = await apiClient.dio.get<Map<String, dynamic>>('/destinations/discover/$id');
      return DestinationModel.fromJson(response.data!['data'] as Map<String, dynamic>);
    } on DioException catch (error) {
      if (error.response?.statusCode == 404) return null;
      rethrow;
    }
  }
}
