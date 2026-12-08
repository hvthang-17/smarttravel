import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/itinerary/data/models/itinerary_model.dart';
import 'itinerary_route_summary.dart';
import 'itinerary_route_geometry.dart';

class ItineraryMapPin extends StatelessWidget {
  const ItineraryMapPin({
    super.key,
    required this.number,
    required this.selected,
    required this.onPressed,
  });

  final int number;
  final bool selected;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      selected: selected,
      child: IconButton(
        onPressed: onPressed,
        tooltip: AppLanguage.text(context, 'Điểm $number'),
        icon: ExcludeSemantics(
          child: Container(
            alignment: Alignment.center,
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: selected ? const Color(0xFFF77F00) : AppTheme.primaryBlue,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 2),
            ),
            child: Text(
              '$number',
              maxLines: 1,
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: selected ? AppTheme.textPrimary : Colors.white,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class ItineraryMapToolbar extends StatelessWidget {
  const ItineraryMapToolbar({super.key, required this.onRecenter});

  final VoidCallback onRecenter;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      alignment: WrapAlignment.end,
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 8,
      runSpacing: 4,
      children: [
        Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(8),
          elevation: 2,
          child: TextButton.icon(
            onPressed: onRecenter,
            style: TextButton.styleFrom(minimumSize: const Size(44, 44)),
            icon: const Icon(Icons.crop_free, size: 16),
            label: const AppText('Căn chỉnh'),
          ),
        ),
      ],
    );
  }
}

class ItineraryMapBackgroundNotice extends StatelessWidget {
  const ItineraryMapBackgroundNotice({
    super.key,
    required this.onRetry,
    this.onShowTimeline,
  });

  final VoidCallback onRetry;
  final VoidCallback? onShowTimeline;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppTheme.surfaceCard,
      borderRadius: BorderRadius.circular(12),
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Semantics(
              liveRegion: true,
              child: const AppText('Một phần nền bản đồ chưa tải được.'),
            ),
            Wrap(
              spacing: 8,
              children: [
                TextButton(onPressed: onRetry, child: const AppText('Tải lại nền')),
                if (onShowTimeline != null)
                  TextButton(onPressed: onShowTimeline, child: const AppText('Xem lịch theo ngày')),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class ItineraryMapStop extends StatelessWidget {
  const ItineraryMapStop({
    super.key,
    required this.item,
    required this.number,
    this.onOpenDetails,
    required this.onDirections,
  });

  final ItineraryItemModel item;
  final int number;
  final VoidCallback? onOpenDetails;
  final VoidCallback onDirections;

  @override
  Widget build(BuildContext context) {
    final routeLabel = routeSourceLabel(item.routeSource);
    final stopName =
        item.destination?.name ?? AppLanguage.text(context, 'Điểm đến');
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      elevation: 3,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AppText('Điểm $number',
                style: const TextStyle(color: AppTheme.textSecondary)),
            Text(stopName,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontWeight: FontWeight.w600)),
              Text(
                [
                  if (item.startTime != null) item.startTime!,
                  AppLanguage.text(context, routeLabel),
                ].join(' · '),
                style: const TextStyle(color: AppTheme.textSecondary),
              ),
            Text(routeMetrics(context, item.travelDistanceKm, item.travelMinutes, item.routeSource),
              style: const TextStyle(color: AppTheme.textSecondary)),
            if ((item.routeSource == 'PROVIDER' || item.routeSource == 'CACHE') && itineraryRoutePoints(item).isEmpty)
              const AppText('Chưa có hình học tuyến hợp lệ để vẽ.', style: TextStyle(color: AppTheme.textSecondary)),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                if (onOpenDetails != null)
                  TextButton(
                    onPressed: onOpenDetails,
                    style:
                        TextButton.styleFrom(minimumSize: const Size(44, 44)),
                    child: const AppText('Xem chi tiết'),
                  ),
                FilledButton.icon(
                  onPressed: onDirections,
                  style:
                      FilledButton.styleFrom(minimumSize: const Size(44, 44)),
                  icon: const Icon(Icons.directions, size: 16),
                  label: const AppText('Chỉ đường'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
