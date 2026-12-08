import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/data/repositories/itinerary_repository.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_route_geometry.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_map_controls.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_map_view.dart';

class _LocalTileProvider extends TileProvider {
  final _image = MemoryImage(base64Decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRusAAAAASUVORK5CYII=',
  ));

  @override
  ImageProvider getImage(TileCoordinates coordinates, TileLayer options) => _image;
}

void main() {
  testWidgets('failed map tiles keep stops visible and offer retry and timeline', (tester) async {
    final item = ItineraryItemModel.fromJson({
      'sequenceOrder': 1,
      'destination': {'id': 12, 'name': 'Cầu Rồng', 'latitude': 16.06, 'longitude': 108.22},
    });
    await tester.pumpWidget(MaterialApp(home: Scaffold(
      body: Builder(builder: (context) => ItineraryMapView(
        items: [item],
        createTileProvider: _LocalTileProvider.new,
        onShowTimeline: () => Navigator.of(context).push(MaterialPageRoute<void>(
          builder: (_) => const Scaffold(body: Text('Timeline restored')),
        )),
      )),
    )));
    await tester.pumpAndSettle();
    final tileFinder = find.byType(TileLayer);
    const coordinates = TileCoordinates(0, 0, 0);
    Future<void> reportFailure(TileLayer layer) async {
      final tile = TileImage(
        vsync: tester,
        coordinates: coordinates,
        imageProvider: layer.tileProvider.getImage(coordinates, layer),
        onLoadComplete: (_) {},
        onLoadError: (_, __, ___) {},
        tileDisplay: const TileDisplay.instantaneous(),
        errorImage: null,
        cancelLoading: Completer<void>(),
      );
      layer.errorTileCallback!(tile, StateError('Fixture tile failed'), null);
      tile.dispose();
      await tester.pumpAndSettle();
    }

    final before = tester.widget<TileLayer>(tileFinder);
    await reportFailure(before);
    expect(find.text('Một phần nền bản đồ chưa tải được.'), findsOneWidget);
    expect(find.text('Powered by Esri'), findsOneWidget);
    expect(find.text('© OpenStreetMap contributors'), findsOneWidget);
    expect(find.text('Cầu Rồng'), findsOneWidget);
    await tester.tap(find.text('Tải lại nền'));
    await tester.pumpAndSettle();
    final after = tester.widget<TileLayer>(tileFinder);
    expect(after.key, isNot(before.key));
    await reportFailure(before);
    expect(find.text('Một phần nền bản đồ chưa tải được.'), findsNothing);
    await reportFailure(after);
    await tester.tap(find.text('Xem lịch theo ngày'));
    await tester.pumpAndSettle();
    expect(find.text('Timeline restored'), findsOneWidget);
  });

  testWidgets('map controls fit 320 dp with large text and perform their actions', (tester) async {
    var recentered = 0;
    var directions = 0;
    var openedDetails = 0;
    final item = ItineraryItemModel.fromJson({
      'sequenceOrder': 1,
      'routeSource': 'UNKNOWN',
      'destination': {'name': 'Một địa điểm có tên dài trong lịch trình Đà Nẵng'},
    });

    await tester.pumpWidget(MaterialApp(
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)),
        child: child!,
      ),
      home: Scaffold(
        body: Center(
          child: SizedBox(
            width: 320,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ItineraryMapToolbar(onRecenter: () => recentered++),
                ItineraryMapStop(
                  item: item,
                  number: 1,
                  onOpenDetails: () => openedDetails++,
                  onDirections: () => directions++,
                ),
              ],
            ),
          ),
        ),
      ),
    ));

    await tester.tap(find.text('Căn chỉnh'));
    await tester.tap(find.text('Xem chi tiết'));
    await tester.tap(find.text('Chỉ đường'));
    expect([recentered, openedDetails, directions], [1, 1, 1]);
    expect(tester.takeException(), isNull);
  });

  test('map only uses valid provider geometry in longitude, latitude order', () {
    final item = {
      'id': 1,
      'sequenceOrder': 1,
      'routePolyline': '[[108.2,16.05],[108.21,16.06],[108.23,16.05]]',
    };
    for (final source in ['PROVIDER', 'CACHE']) {
      final points = itineraryRoutePoints(ItineraryItemModel.fromJson({...item, 'routeSource': source}));
      expect(points, hasLength(3));
      expect(points[1].latitude, 16.06);
      expect(points[1].longitude, 108.21);
    }
    for (final source in ['HAVERSINE', 'UNKNOWN']) {
      expect(itineraryRoutePoints(ItineraryItemModel.fromJson({...item, 'routeSource': source})), isEmpty);
    }
    for (final bad in ['x', '[[180,91],[108,16]]', '[[108,16],["108",16]]']) {
      expect(itineraryRoutePoints(ItineraryItemModel.fromJson({
        ...item, 'routeSource': 'PROVIDER', 'routePolyline': bad,
      })), isEmpty);
    }
  });

  test('saved trips remain readable on outage while authorization errors reject cache', () async {
    final fixture = (jsonDecode(File('../contracts/schema-sync.json').readAsStringSync())
        as Map<String, dynamic>)['trip'] as Map<String, dynamic>;
    final trip = {...fixture, 'status': 'SAVED'};
    final id = trip['id'] as int;
    final dio = Dio();
    int? failure;
    dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      if (failure == null) {
        handler.resolve(Response(requestOptions: options, data: {
          'data': options.path == '/itineraries' ? [trip] : trip,
        }));
      } else {
        handler.reject(DioException(
          requestOptions: options,
          type: failure == 0 ? DioExceptionType.connectionError : DioExceptionType.badResponse,
          response: failure == 0 ? null : Response(requestOptions: options, statusCode: failure),
        ));
      }
    }));
    final repository = ItineraryRepository(dio);
    expect((await repository.getMyItineraries()).single.id, id);
    failure = 0;
    expect((await repository.getMyItineraries()).single.id, id);
    expect(repository.usedCachedList, isTrue);
    expect((await repository.getItineraryById(id))?.id, id);
    expect(repository.usedCachedTrip(id), isTrue);
    await expectLater(ItineraryRepository(dio).getItineraryById(id), throwsException);
    failure = 403;
    await expectLater(repository.getItineraryById(id), throwsException);
    failure = 503;
    await expectLater(repository.getItineraryById(id), throwsException);
  });

  test('geometry guard rejects wrong shapes and oversized paths without inventing a route', () {
    for (final geometry in ['null', '{}', '[]', '[[108,16]]', '[[108,16,0],[109,17,0]]',
      jsonEncode(List.generate(10001, (_) => [108, 16]))]) {
      expect(itineraryRoutePoints(ItineraryItemModel.fromJson({
        'sequenceOrder': 1, 'routeSource': 'PROVIDER', 'routePolyline': geometry,
      })), isEmpty);
    }
    final points = itineraryRoutePoints(ItineraryItemModel.fromJson({
      'sequenceOrder': 1, 'routeSource': 'CACHE', 'routePolyline': '[[0,0],[180,90]]',
    }));
    expect(points, hasLength(2)); expect(points.first.latitude, 0); expect(points.last.longitude, 180);
  });
}
