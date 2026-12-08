import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' hide Path;
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'package:url_launcher/url_launcher.dart';

import 'itinerary_map_controls.dart';
import 'itinerary_route_geometry.dart';
import 'itinerary_map_attribution.dart';


class ItineraryMapView extends StatefulWidget {
  final List<ItineraryItemModel> items;
  final ValueChanged<ItineraryItemModel>? onItemTap;
  final VoidCallback? onShowTimeline;
  final TileProvider Function()? createTileProvider;
  final String transport;

  const ItineraryMapView({
    super.key,
    required this.items,
    this.transport = 'unspecified',
    this.onItemTap,
    this.onShowTimeline,
    this.createTileProvider,
  });

  @override
  State<ItineraryMapView> createState() => _ItineraryMapViewState();
}

class _ItineraryMapViewState extends State<ItineraryMapView> {
  int? _selectedItemIndex;
  final MapController _mapController = MapController();
  final ScrollController _stopScroll = ScrollController();
  bool _hasTileErrors = false;
  int _tileAttempt = 0;
  late TileProvider? _tileProvider = widget.createTileProvider?.call();

  static const LatLng _daNangCenter = LatLng(16.0544, 108.2022);

  @override
  void didUpdateWidget(covariant ItineraryMapView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.items != widget.items) {
      _selectedItemIndex = null;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _extractValidCoordinates().isNotEmpty) _fitBounds();
      });
    }
  }

  bool _isValidCoordinate(double? lat, double? lng) {
    if (lat == null || lng == null) return false;
    return lat >= -90.0 && lat <= 90.0 && lng >= -180.0 && lng <= 180.0;
  }

  @override
  void dispose() {
    _mapController.dispose();
    _stopScroll.dispose();
    super.dispose();
  }

  void _reportTileError(int attempt) {
    if (_hasTileErrors || attempt != _tileAttempt) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !_hasTileErrors && attempt == _tileAttempt) {
        setState(() => _hasTileErrors = true);
      }
    });
    WidgetsBinding.instance.ensureVisualUpdate();
  }

  void _retryTiles() {
    setState(() {
      _hasTileErrors = false;
      _tileAttempt++;
      _tileProvider = widget.createTileProvider?.call();
    });
  }

  List<LatLng> _extractValidCoordinates() {
    final List<LatLng> points = [];
    for (final item in widget.items) {
      final dest = item.destination;
      if (dest != null && _isValidCoordinate(dest.latitude, dest.longitude)) {
        points.add(LatLng(dest.latitude!, dest.longitude!));
      }
    }
    return points;
  }

  void _fitBounds() {
    final points = {
      ..._extractValidCoordinates(),
      for (final item in widget.items) ...itineraryRoutePoints(item),
    }.toList();
    if (points.isEmpty) {
      _mapController.move(_daNangCenter, 12.0);
      return;
    }
    if (points.length == 1) {
      _mapController.move(points.first, 14.5);
      return;
    }

    final bounds = LatLngBounds.fromPoints(points);
    _mapController.fitCamera(
      CameraFit.bounds(
        bounds: bounds,
        padding: const EdgeInsets.fromLTRB(40, 60, 40, 40),
      ),
    );
  }

  Future<void> _openGoogleMaps(ItineraryItemModel item) async {
    final dest = item.destination;
    final lat = dest?.latitude;
    final lng = dest?.longitude;
    final name = dest?.name ?? 'Điểm đến';

    final Uri targetUri;

    if (_isValidCoordinate(lat, lng)) {
      final mode = switch (widget.transport) {
        'walking' => 'walking',
        'motorbike' => 'two-wheeler',
        'car' || 'taxi' => 'driving',
        _ => null,
      };
      targetUri = Uri.https('www.google.com', '/maps/dir/', {
        'api': '1',
        'destination': '$lat,$lng',
        if (mode != null) 'travelmode': mode,
      });
    } else {
      final encodedQuery = Uri.encodeComponent('$name Đà Nẵng');
      targetUri = Uri.parse(
        'https://www.google.com/maps/search/?api=1&query=$encodedQuery',
      );
    }

    if (await _launch(targetUri, LaunchMode.externalApplication) ||
        await _launch(targetUri, LaunchMode.platformDefault)) {
      return;
    }
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: AppText('Không thể mở Google Maps trên thiết bị này.')),
      );
    }
  }

  Future<bool> _launch(Uri uri, LaunchMode mode) async {
    try {
      return await launchUrl(uri, mode: mode);
    } catch (_) {
      return false;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.items.isEmpty) {
      return const Center(
        child: AppText(
          'Không có điểm đến nào trong ngày này',
          style: TextStyle(color: Color(0xFF64748B)),
        ),
      );
    }

    final validPoints = _extractValidCoordinates();
    if (validPoints.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(16),
          child: AppText('Các điểm trong ngày này chưa có tọa độ. Bạn vẫn có thể xem lịch theo ngày.',
              textAlign: TextAlign.center),
        ),
      );
    }
    final selectedIndex = _selectedItemIndex ?? widget.items.indexWhere(
      (item) => _isValidCoordinate(item.destination?.latitude, item.destination?.longitude),
    );
    final selectedItem = widget.items[selectedIndex];
    final routes = widget.items.map(itineraryRoutePoints).where((points) => points.isNotEmpty);

    final initialCenter =
        validPoints.isNotEmpty ? validPoints.first : _daNangCenter;
    final tileAttempt = _tileAttempt;

    return LayoutBuilder(builder: (context, constraints) => Column(children: [
      Expanded(child: Stack(
      children: [
        FlutterMap(
          mapController: _mapController,
          options: MapOptions(
            initialCenter: initialCenter,
            initialZoom: validPoints.length > 1 ? 12.0 : 13.5,
            minZoom: 4.0,
            maxZoom: 18.0,
            onMapReady: () {
              _fitBounds();
            },
          ),
          children: [
            TileLayer(
              key: ValueKey(tileAttempt),
              tileProvider: _tileProvider,
              urlTemplate: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
              maxZoom: 19,
              evictErrorTileStrategy: EvictErrorTileStrategy.dispose,
              errorTileCallback: (_, __, ___) => _reportTileError(tileAttempt),
            ),

            PolylineLayer(polylines: [
              for (final points in routes)
                Polyline(points: points, color: const Color(0xFF0077B6), strokeWidth: 4),
            ]),
            MarkerLayer(
              markers: List<Marker?>.generate(widget.items.length, (index) {
                final item = widget.items[index];
                final dest = item.destination;

                if (dest == null ||
                    !_isValidCoordinate(dest.latitude, dest.longitude)) {
                  return null;
                }

                final point = LatLng(dest.latitude!, dest.longitude!);
                final isSelected = index == selectedIndex;

                return Marker(
                  point: point,
                  width: 48,
                  height: 48,
                  alignment: Alignment.center,
                  child: ItineraryMapPin(
                    number: index + 1,
                    selected: isSelected,
                    onPressed: () {
                      setState(() => _selectedItemIndex = index);
                      _mapController.move(
                          point, math.max(_mapController.camera.zoom, 14.0));
                    },
                  ),
                );
              }).nonNulls.toList(),
            ),
          ],
        ),

        Positioned(
          top: 12,
          left: 12,
          right: 12,
          child: _hasTileErrors
              ? ItineraryMapBackgroundNotice(
                  onRetry: _retryTiles,
                  onShowTimeline: widget.onShowTimeline,
                )
              : ItineraryMapToolbar(onRecenter: _fitBounds),
        ),
      ],
    )),
      ConstrainedBox(constraints: BoxConstraints(maxHeight: constraints.maxHeight * 0.45),
        child: Scrollbar(controller: _stopScroll, thumbVisibility: true,
          child: SingleChildScrollView(controller: _stopScroll, child: Padding(padding: const EdgeInsets.all(12),
          child: ItineraryMapStop(
            item: selectedItem,
            number: selectedIndex + 1,
            onOpenDetails: widget.onItemTap == null || selectedItem.destination?.id == null
                ? null
                : () => widget.onItemTap!(selectedItem),
            onDirections: () => _openGoogleMaps(selectedItem),
          ),
        ))),
      ),
      const ItineraryMapAttribution(),
    ]));
  }
}
