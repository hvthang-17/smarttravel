import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/trip_failure.dart';
import 'package:smarttravel_mobile/features/itinerary/data/repositories/itinerary_repository.dart';

class CacheAdapter implements HttpClientAdapter {
  bool offline = false;
  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? stream, Future<void>? cancel) async {
    if (offline) throw DioException(requestOptions: options, type: DioExceptionType.connectionError);
    Map<String, dynamic> trip(int id) => {'id': id, 'title': 'Trip $id', 'status': 'SAVED', 'days': <dynamic>[]};
    final page = options.queryParameters['page'] as int?;
    final data = page == null ? trip(int.parse(options.path.split('/').last)) : {
      'items': List.generate(24, (i) => trip(page * 24 + i + 1)), 'hasNext': true, 'total': 1000,
    };
    return ResponseBody.fromString(jsonEncode({'success': true, 'data': data}), 200,
      headers: {Headers.contentTypeHeader: [Headers.jsonContentType]});
  }
  @override
  void close({bool force = false}) {}
}

void main() {
  test('detail LRU bounds online reads and promotes offline hits', () async {
    final adapter = CacheAdapter(); final dio = Dio()..httpClientAdapter = adapter;
    final repo = ItineraryRepository(dio);
    for (var id = 1; id <= ItineraryRepository.detailCacheCapacity; id++) { await repo.getItineraryById(id); }
    adapter.offline = true;
    expect((await repo.getItineraryById(1))!.id, 1);
    adapter.offline = false;
    await repo.getItineraryById(65);
    adapter.offline = true;
    await expectLater(repo.getItineraryById(2), throwsA(isA<TripFailure>()));
    expect((await repo.getItineraryById(1))!.id, 1);
    expect((await repo.getItineraryById(65))!.id, 65);
  });

  test('loading list pages also respects detail capacity', () async {
    final adapter = CacheAdapter(); final dio = Dio()..httpClientAdapter = adapter;
    final repo = ItineraryRepository(dio);
    for (var page = 0; page < 20; page++) { await repo.getSavedPage('', 'ALL', page); }
    adapter.offline = true;
    await expectLater(repo.getItineraryById(1), throwsA(isA<TripFailure>()));
    expect((await repo.getItineraryById(480))!.id, 480);
    await expectLater(repo.getSavedPage('', 'ALL', 0), throwsA(isA<TripFailure>()));
    expect((await repo.getSavedPage('', 'ALL', 19)).cached, isTrue);
  });
}
