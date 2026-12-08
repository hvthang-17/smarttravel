import 'dart:convert';

import 'package:latlong2/latlong.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';

List<LatLng> itineraryRoutePoints(ItineraryItemModel item) {
  final geometry = item.routePolyline;
  if ((item.routeSource != 'PROVIDER' && item.routeSource != 'CACHE') ||
      geometry == null ||
      geometry.isEmpty) {
    return const [];
  }
  try {
    final coordinates = jsonDecode(geometry);
    if (coordinates is! List ||
        coordinates.length < 2 ||
        coordinates.length > 10000) {
      return const [];
    }
    final points = <LatLng>[];
    for (final coordinate in coordinates) {
      if (coordinate is! List ||
          coordinate.length != 2 ||
          coordinate[0] is! num ||
          coordinate[1] is! num) {
        return const [];
      }
      final lon = (coordinate[0] as num).toDouble();
      final lat = (coordinate[1] as num).toDouble();
      if (!lat.isFinite || !lon.isFinite || lat.abs() > 90 || lon.abs() > 180) {
        return const [];
      }
      points.add(LatLng(lat, lon));
    }
    return points;
  } on FormatException {
    return const [];
  }
}
