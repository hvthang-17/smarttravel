import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/core/widgets/adaptive_columns.dart';
import 'package:smarttravel_mobile/features/weather/data/models/weather_model.dart';

class WeatherMetricsGrid extends StatelessWidget {
  const WeatherMetricsGrid({super.key, required this.weather});

  final WeatherData weather;

  @override
  Widget build(BuildContext context) {
    final metrics = [
      (Icons.water_drop_outlined, 'Độ ẩm', weather.humidity == null
          ? 'Chưa rõ' : '${weather.humidity}%'),
      (Icons.air, 'Tốc độ gió', weather.windSpeed == null
          ? 'Chưa rõ' : '${weather.windSpeed!.toStringAsFixed(1)} km/h'),
      (Icons.umbrella_outlined, 'Lượng mưa', weather.precipitation == null
          ? 'Chưa rõ' : '${weather.precipitation!.toStringAsFixed(1)} mm'),
      (weather.isDay == false ? Icons.nightlight_round : Icons.wb_sunny_outlined,
        'Thời điểm', weather.isDay == null ? 'Chưa rõ' : weather.isDay! ? 'Ban ngày' : 'Ban đêm'),
    ];
    final text = Theme.of(context).textTheme;
    return AdaptiveColumns(
      minColumnWidth: 112,
      maxColumns: 2,
      children: [
        for (final (icon, label, value) in metrics)
          DecoratedBox(
            decoration: BoxDecoration(
              color: AppTheme.primarySurface,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(icon, color: AppTheme.primaryBlue, size: 20),
                  const SizedBox(height: 6),
                  AppText(label, style: text.bodySmall?.copyWith(color: AppTheme.textSecondary)),
                  const SizedBox(height: 2),
                  AppText(value, style: text.titleSmall),
                ],
              ),
            ),
          ),
      ],
    );
  }
}
