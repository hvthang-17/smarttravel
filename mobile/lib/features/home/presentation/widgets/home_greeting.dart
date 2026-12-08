import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:smarttravel_mobile/features/weather/presentation/widgets/weather_pill.dart';

class HomeGreeting extends StatelessWidget {
  const HomeGreeting({super.key, required this.userName});

  final String userName;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: AppTheme.seaDeep,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText('Xin chào!', style: text.titleSmall?.copyWith(color: AppTheme.primarySurface)),
              const SizedBox(height: 4),
              Text(userName, maxLines: 2, overflow: TextOverflow.ellipsis,
                style: text.headlineSmall?.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              const WeatherPill(),
            ],
          ),
        ),
      ),
    );
  }
}
