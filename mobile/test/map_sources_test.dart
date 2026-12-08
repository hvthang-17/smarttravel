import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_map_attribution.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_map_controls.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/itinerary_map_view.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/travel_leg_connector.dart';

class LocalTiles extends TileProvider {
  static late MemoryImage image;
  @override
  ImageProvider getImage(TileCoordinates coordinates, TileLayer options) => image;
}

ItineraryItemModel leg(String source, {int number = 1, String? geometry, double? distance = 3.42, int? minutes = 17}) =>
  ItineraryItemModel.fromJson({'sequenceOrder': number, 'routeSource': source,
    'routePolyline': geometry ?? '[[108.2,16.05],[108.21,16.06]]', 'travelDistanceKm': distance, 'travelMinutes': minutes,
    'destination': {'id': number, 'name': 'Stop $number', 'latitude': 16.05 + number * 0.001, 'longitude': 108.2 + number * 0.001}});

void main() {
  setUpAll(() async {
    final recorder = ui.PictureRecorder();
    ui.Canvas(recorder).drawColor(const Color(0xFFEAF4F3), ui.BlendMode.src);
    final picture = recorder.endRecording();
    final image = await picture.toImage(64, 64);
    final data = await image.toByteData(format: ui.ImageByteFormat.png);
    LocalTiles.image = MemoryImage(data!.buffer.asUint8List());
    image.dispose(); picture.dispose();
    const fontPath = String.fromEnvironment('GH06_FONT');
    if (fontPath.isNotEmpty) {
      final font = await File(fontPath).readAsBytes();
      await (FontLoader('Roboto')..addFont(Future.value(ByteData.sublistView(font)))).load();
      await (FontLoader('MaterialIcons')..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'))).load();
    }
  });
  testWidgets('map and timeline use backend metrics and distinguish service, cache, estimate and unknown', (tester) async {
    for (final entry in {
      'PROVIDER': 'Chặng đến từ dịch vụ định tuyến', 'CACHE': 'Chặng đến từ bộ nhớ đệm',
      'HAVERSINE': 'Chặng đến ước tính', 'UNKNOWN': 'Chặng đến chưa có dữ liệu', 'FUTURE': 'Chặng đến chưa có dữ liệu',
    }.entries) {
      final item = leg(entry.key);
      await tester.pumpWidget(MaterialApp(home: Scaffold(body: Column(children: [
        ItineraryMapStop(item: item, number: 1, onDirections: () {}),
        TravelLegConnector(distanceKm: item.travelDistanceKm, durationMinutes: item.travelMinutes, routeSource: item.routeSource),
      ]))));
      expect(find.textContaining(entry.value), findsNWidgets(2));
      if (['UNKNOWN', 'FUTURE'].contains(entry.key)) {
        expect(find.textContaining('3.4 km'), findsNothing);
        expect(find.textContaining('Chưa có dữ liệu di chuyển'), findsNWidgets(2));
      } else {
        expect(find.textContaining('17 phút · 3.4 km'), findsNWidgets(2));
      }
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('zero and short distances stay visible and invalid geometry is not called an estimate', (tester) async {
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: Column(children: [
      ItineraryMapStop(item: leg('CACHE', geometry: 'bad', distance: 0, minutes: 0), number: 1, onDirections: () {}),
      const TravelLegConnector(distanceKm: 0.02, durationMinutes: 1, routeSource: 'HAVERSINE'),
    ]))));
    expect(find.text('0 phút · 0 km'), findsOneWidget);
    expect(find.textContaining('1 phút · <0.1 km'), findsOneWidget);
    expect(find.text('Chưa có hình học tuyến hợp lệ để vẽ.'), findsOneWidget);
    expect(find.text('Chặng đến từ bộ nhớ đệm'), findsOneWidget);
  });

  testWidgets('missing negative and non-finite metrics never become valid travel values', (tester) async {
    for (final metrics in <(double?, int?)>[(null, 17), (-1, 17), (double.nan, 17),
      (double.infinity, 17), (3.42, null), (3.42, -1)]) {
      await tester.pumpWidget(MaterialApp(home: Scaffold(body: ItineraryMapStop(
        item: leg('PROVIDER', distance: metrics.$1, minutes: metrics.$2), number: 1, onDirections: () {}))));
      expect(find.text('Chưa có dữ liệu di chuyển'), findsOneWidget);
      expect(find.textContaining('NaN'), findsNothing);
      expect(find.textContaining('Infinity'), findsNothing);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('only service/cache polylines render separately and selected stop matches its metrics', (tester) async {
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: ItineraryMapView(
      items: [leg('PROVIDER'), leg('CACHE', number: 2, distance: 7.81, minutes: 29),
        leg('HAVERSINE', number: 3), leg('UNKNOWN', number: 4)], createTileProvider: LocalTiles.new,
    ))));
    await tester.pumpAndSettle();
    final routes = tester.widget<PolylineLayer>(find.byType(PolylineLayer)).polylines;
    expect(routes, hasLength(2));
    expect(routes.first.points.first.latitude, 16.05);
    expect(routes.first.points.first.longitude, 108.2);
    expect(routes.first.points, hasLength(2));
    await tester.tap(find.byTooltip('Điểm 2')); await tester.pumpAndSettle();
    expect(find.text('Chặng đến từ bộ nhớ đệm'), findsOneWidget);
    expect(find.text('29 phút · 7.8 km'), findsOneWidget);
    expect(find.text('Powered by Esri'), findsOneWidget);
    expect(find.text('© OpenStreetMap contributors'), findsOneWidget);
  });

  testWidgets('attribution links and full source dialog work at 320 dp and text 200 percent', (tester) async {
    final opened = <Uri>[];
    await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)), child: child!),
      home: Scaffold(body: SizedBox(width: 320, child: ItineraryMapAttribution(
        openLink: (uri) async { opened.add(uri); return true; },
      )))));
    for (final label in ['Powered by Esri', 'GraphHopper', '© OpenStreetMap contributors']) {
      await tester.tap(find.text(label)); await tester.pumpAndSettle();
    }
    expect(opened.map((uri) => uri.host), ['www.esri.com', 'www.graphhopper.com', 'www.openstreetmap.org']);
    await tester.tap(find.byTooltip('Nguồn bản đồ và định tuyến')); await tester.pumpAndSettle();
    expect(find.text(ItineraryMapAttribution.esriSources), findsOneWidget);
    await tester.ensureVisible(find.text('Thông tin bản đồ Esri'));
    await tester.tap(find.text('Thông tin bản đồ Esri')); await tester.pumpAndSettle();
    expect(opened.last.host, 'server.arcgisonline.com');
    for (final label in ['GraphHopper', '© OpenStreetMap contributors', 'OSRM']) {
      final link = find.descendant(of: find.byType(AlertDialog), matching: find.text(label));
      await tester.ensureVisible(link); await tester.tap(link); await tester.pumpAndSettle();
    }
    expect(opened.last.host, 'project-osrm.org');
    await tester.sendKeyEvent(LogicalKeyboardKey.escape); await tester.pumpAndSettle();
    expect(find.byType(AlertDialog), findsNothing);
    await tester.tap(find.byTooltip('Nguồn bản đồ và định tuyến')); await tester.pumpAndSettle();
    await tester.tap(find.text('Đóng')); await tester.pumpAndSettle();
    expect(find.byType(AlertDialog), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('map on a small screen keeps attribution separate from a scrollable stop card', (tester) async {
    final boundaryKey = GlobalKey();
    tester.view.physicalSize = const Size(320, 560); tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize); addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)), child: child!),
      home: Scaffold(body: RepaintBoundary(key: boundaryKey, child: ColoredBox(color: AppTheme.bgCanvas,
        child: ItineraryMapView(items: [leg('PROVIDER')], createTileProvider: LocalTiles.new))))));
    await tester.pumpAndSettle();
    expect(find.text('Powered by Esri'), findsOneWidget);
    expect(tester.getRect(find.byType(ItineraryMapAttribution)).overlaps(tester.getRect(find.byType(FlutterMap))), isFalse);
    expect(tester.takeException(), isNull);
    await tester.runAsync(() async {
      final boundary = boundaryKey.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      final image = await boundary.toImage();
      final data = await image.toByteData(format: ui.ImageByteFormat.png);
      const suffix = String.fromEnvironment('GH06_FONT') == '' ? '-widget' : '';
      await File('build/gh06-map-320$suffix.png').writeAsBytes(data!.buffer.asUint8List());
      image.dispose();
    });
    await tester.drag(find.byType(SingleChildScrollView).first, const Offset(0, -160)); await tester.pumpAndSettle();
    expect(find.text('Chỉ đường').hitTestable(), findsOneWidget);
  });

  testWidgets('English route labels and metrics use translated fragments', (tester) async {
    final english = (jsonDecode(File('../shared/translations/en.json').readAsStringSync()) as Map<String, dynamic>).cast<String, String>();
    await tester.pumpWidget(AppLanguage(language: 'en', english: english, child: MaterialApp(home: Scaffold(
      body: ItineraryMapStop(item: leg('CACHE'), number: 1, onDirections: () {})))));
    expect(find.text('Incoming leg from cache'), findsOneWidget);
    expect(find.text('17 minutes · 3.4 km'), findsOneWidget);
  });

  testWidgets('failed attribution launch shows an actionable failure instead of success', (tester) async {
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: ItineraryMapAttribution(openLink: (_) async => false))));
    await tester.tap(find.text('GraphHopper')); await tester.pumpAndSettle();
    expect(find.text('Không thể mở liên kết nguồn bản đồ.'), findsOneWidget);
  });
}
