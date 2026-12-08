import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:flutter/material.dart';
import 'itinerary_route_summary.dart';

class TravelLegConnector extends StatelessWidget {
  final double? distanceKm;
  final int? durationMinutes;
  final String routeSource;
  final bool fromOrigin;

  const TravelLegConnector({
    super.key,
    required this.distanceKm,
    required this.durationMinutes,
    this.routeSource = 'UNKNOWN',
    this.fromOrigin = false,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          const SizedBox(width: 15),
          Container(
            width: 2,
            height: 32,
            color: const Color(0xFFCBD5E1),
          ),
          const SizedBox(width: 15),
          Flexible(child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(999),
              border: Border.all(color: const Color(0xFFCBD5E1)),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.route_outlined,
                  size: 14,
                  color: Color(0xFF0077B6),
                ),
                const SizedBox(width: 6),
                Flexible(child: AppText(
                  '${fromOrigin ? '${AppLanguage.text(context, 'Từ điểm xuất phát')} · ' : ''}'
                  '${routeMetrics(context, distanceKm, durationMinutes, routeSource)} · '
                  '${AppLanguage.text(context, routeSourceLabel(routeSource))}',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF64748B),
                  ),
                )),
              ],
            ),
          )),
        ],
      ),
    );
  }
}
