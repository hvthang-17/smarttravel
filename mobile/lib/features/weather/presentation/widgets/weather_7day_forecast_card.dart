import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/weather/data/models/weather_model.dart';

class Weather7DayForecastCard extends StatelessWidget {
  const Weather7DayForecastCard({super.key, required this.dailyForecast});

  final List<DailyForecast> dailyForecast;

  String _label(String date) {
    final parts = date.split('-');
    return parts.length == 3 ? '${parts[2]}/${parts[1]}' : date;
  }

  @override
  Widget build(BuildContext context) {
    if (dailyForecast.isEmpty) return const AppText('Chưa có dự báo theo ngày.');
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final day in dailyForecast) ...[
          const Divider(height: 1, color: AppTheme.borderSubtle),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(day.materialIcon, color: AppTheme.primaryBlue, size: 22),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(_label(day.date), style: text.titleSmall),
                      const SizedBox(height: 4),
                      AppText(day.condition, style: text.bodyMedium),
                      const SizedBox(height: 4),
                      Wrap(
                        spacing: 16,
                        runSpacing: 4,
                        children: [
                          Text('${day.minTemp.round()}°–${day.maxTemp.round()}°C',
                              style: text.bodySmall?.copyWith(color: AppTheme.textSecondary)),
                          if (day.precipitationProbability >= 0)
                            AppText('Khả năng mưa: ${day.precipitationProbability}%',
                                style: text.bodySmall?.copyWith(color: AppTheme.textSecondary)),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}
