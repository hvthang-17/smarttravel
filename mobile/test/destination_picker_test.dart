import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:smarttravel_mobile/features/destination/data/models/destination_model.dart';
import 'package:smarttravel_mobile/features/destination/data/models/discovery_models.dart';
import 'package:smarttravel_mobile/features/itinerary/presentation/widgets/itinerary/add_destination_bottom_sheet.dart';

DestinationModel point(int id) => DestinationModel.fromJson({'id': id, 'name': 'Place $id'});

void main() {
  testWidgets('modal opens immediately, clears search, selects and closes by keyboard', (tester) async {
    int? selected;
    await tester.pumpWidget(MaterialApp(home: Builder(builder: (context) => Scaffold(body: TextButton(
      onPressed: () => AddDestinationBottomSheet.show(context: context, dayNumber: 1,
        onSelectDestination: (d) => selected = d.id,
        loadPage: (search, page, token) async => DiscoveryPage([point(5)], false)), child: const Text('Open'))))));
    await tester.tap(find.text('Open')); await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'beach');
    await tester.pump(const Duration(milliseconds: 301)); await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Xóa tìm kiếm'));
    await tester.pump(const Duration(milliseconds: 301)); await tester.pumpAndSettle();
    expect(tester.widget<TextField>(find.byType(TextField)).controller!.text, '');
    await tester.tap(find.text('Place 5')); await tester.pumpAndSettle();
    expect(selected, 5); expect(find.byType(TextField), findsNothing);
    await tester.tap(find.text('Open')); await tester.pumpAndSettle();
    await tester.sendKeyEvent(LogicalKeyboardKey.escape); await tester.pumpAndSettle();
    expect(find.byType(TextField), findsNothing);
    await tester.tap(find.text('Open')); await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Đóng')); await tester.pumpAndSettle();
    expect(find.byType(TextField), findsNothing);
  });

  testWidgets('sheet opens while loading, retries next page and filters excluded places', (tester) async {
    final first = Completer<DiscoveryPage>();
    final pages = <int>[];
    var failNext = true;
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: AddDestinationBottomSheet(
      dayNumber: 1, excludedIds: const {1}, onSelectDestination: (_) {},
      loadPage: (search, page, cancel) async {
        pages.add(page);
        if (page == 0) return first.future;
        if (failNext) { failNext = false; throw Exception('offline'); }
        return DiscoveryPage([point(3)], false);
      },
    ))));
    expect(find.byType(TextField), findsOneWidget);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    first.complete(DiscoveryPage([point(1), point(2)], true));
    await tester.pumpAndSettle();
    expect(find.text('Place 1'), findsNothing);
    expect(find.text('Place 2'), findsOneWidget);
    await tester.tap(find.text('Tải thêm địa điểm')); await tester.pumpAndSettle();
    expect(find.text('Place 2'), findsOneWidget);
    await tester.tap(find.text('Thử lại')); await tester.pumpAndSettle();
    expect(find.text('Place 3'), findsOneWidget);
    expect(pages, [0, 1, 1]);
  });

  testWidgets('search debounces, cancels stale requests and resets page', (tester) async {
    final stale = Completer<DiscoveryPage>();
    final tokens = <CancelToken>[];
    final searches = <String>[];
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: AddDestinationBottomSheet(
      dayNumber: 1, onSelectDestination: (_) {}, loadPage: (search, page, cancel) {
        tokens.add(cancel); searches.add(search); expect(page, 0);
        return search.isEmpty ? stale.future : Future.value(DiscoveryPage([point(2)], false));
      },
    ))));
    await tester.enterText(find.byType(TextField), 'be');
    await tester.pump(const Duration(milliseconds: 150));
    await tester.enterText(find.byType(TextField), 'beach');
    await tester.pump(const Duration(milliseconds: 301)); await tester.pumpAndSettle();
    expect(tokens.first.isCancelled, isTrue);
    expect(searches, ['', 'beach']);
    stale.complete(DiscoveryPage([point(1)], true)); await tester.pumpAndSettle();
    expect(find.text('Place 1'), findsNothing);
    expect(find.text('Place 2'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    expect(tokens.last.isCancelled, isTrue);
  });

  testWidgets('small screen and keyboard retain usable search without overflow', (tester) async {
    tester.view.physicalSize = const Size(360, 640); tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize); addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(MaterialApp(home: MediaQuery(
      data: const MediaQueryData(size: Size(360,640), viewInsets: EdgeInsets.only(bottom: 220), textScaler: TextScaler.linear(1.3)),
      child: Scaffold(body: AddDestinationBottomSheet(dayNumber: 1, onSelectDestination: (_) {},
        loadPage: (_, page, token) async => const DiscoveryPage([], false))))));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(find.byType(TextField), findsOneWidget);
    expect(find.byTooltip('Đóng'), findsOneWidget);
  });
}
