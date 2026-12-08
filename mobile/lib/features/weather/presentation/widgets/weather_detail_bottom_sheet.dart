import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/weather/data/models/weather_model.dart';
import 'package:smarttravel_mobile/features/weather/presentation/providers/weather_provider.dart';

import 'weather_7day_forecast_card.dart';
import 'weather_metrics_grid.dart';

class WeatherDetailBottomSheet extends ConsumerWidget {
  const WeatherDetailBottomSheet({super.key, required this.weather});

  final WeatherData weather;

  static Future<void> show(BuildContext context, WeatherData weather) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      backgroundColor: AppTheme.surfaceCard,
      builder: (_) => WeatherDetailBottomSheet(weather: weather),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final current = ref.watch(weatherProvider);
    final reading = current.valueOrNull ?? weather;
    final text = Theme.of(context).textTheme;
    final retry = current.isLoading ? null : () => ref.invalidate(weatherProvider);

    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .84),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(child: AppText('Dự báo thời tiết', style: text.titleLarge)),
                  IconButton(
                    tooltip: AppLanguage.text(context, 'Đóng'),
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close),
                  ),
                ],
              ),
              if (current.isLoading) ...[
                const LinearProgressIndicator(),
                const SizedBox(height: 8),
                const AppText('Đang tải dự báo…'),
              ],
              if (!reading.available) ...[
                const AppText('Chưa có dữ liệu thời tiết'),
                const SizedBox(height: 8),
                TextButton(onPressed: retry, child: const AppText('Thử lại')),
              ] else ...[
                const SizedBox(height: 8),
                _ForecastLead(weather: reading),
                const SizedBox(height: 12),
                AppText('Mốc dự báo: ${reading.modelTime}', style: text.bodySmall),
                const Text('Open-Meteo', style: TextStyle(color: AppTheme.textSecondary)),
                if (reading.stale)
                  AppText('Dữ liệu cũ', style: text.bodyMedium?.copyWith(color: AppTheme.statusWarning)),
                if (current.hasError)
                  const AppText('Chưa tải được dự báo mới. Bạn đang xem dữ liệu gần nhất.'),
                TextButton.icon(
                  onPressed: retry,
                  icon: const Icon(Icons.refresh),
                  label: const AppText('Làm mới'),
                ),
                const SizedBox(height: 8),
                WeatherMetricsGrid(weather: reading),
                if (reading.travelAdvice?.trim().isNotEmpty == true) ...[
                  const SizedBox(height: 20),
                  AppText('Gợi ý theo thời tiết', style: text.titleMedium),
                  const SizedBox(height: 4),
                  AppText(reading.travelAdvice!),
                ],
                const SizedBox(height: 24),
                AppText('Dự báo theo ngày', style: text.titleMedium),
                const SizedBox(height: 12),
                Weather7DayForecastCard(dailyForecast: reading.dailyForecast),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _ForecastLead extends StatelessWidget {
  const _ForecastLead({required this.weather});

  final WeatherData weather;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.seaDeep,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(weather.cityName, style: text.titleMedium?.copyWith(color: Colors.white)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 12,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text('${weather.temperature!.round()}°C',
                  style: text.headlineLarge?.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
              Icon(weather.materialIcon, size: 28, color: AppTheme.primarySurface),
            ],
          ),
          const SizedBox(height: 4),
          AppText(weather.condition, style: text.bodyLarge?.copyWith(color: Colors.white)),
          if (weather.apparentTemperature != null)
            AppText('Cảm giác như ${weather.apparentTempFormatted}',
                style: text.bodyMedium?.copyWith(color: AppTheme.primarySurface)),
        ],
      ),
    );
  }
}
