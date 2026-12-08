import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';

class TravelNavigationBar extends StatelessWidget {
  const TravelNavigationBar({super.key, required this.index, required this.onSelected});

  final int index;
  final ValueChanged<int> onSelected;

  static const tabs = [
    ('Khám phá', 'Khám phá', Icons.explore_outlined, Icons.explore),
    ('Tạo chuyến', 'Tạo chuyến đi', Icons.add_location_alt_outlined, Icons.add_location_alt),
    ('Lịch trình', 'Lịch trình', Icons.calendar_month_outlined, Icons.calendar_month),
    ('Hồ sơ', 'Hồ sơ', Icons.person_outline, Icons.person),
  ];

  @override
  Widget build(BuildContext context) {
    final labels = [for (final tab in tabs) AppLanguage.text(context, tab.$1)];
    final style = Theme.of(context).textTheme.labelMedium!;
    final scaler = MediaQuery.textScalerOf(context);
    return DecoratedBox(
      decoration: const BoxDecoration(border: Border(top: BorderSide(color: AppTheme.borderSubtle))),
      child: LayoutBuilder(builder: (context, constraints) {
        final labelWidth = constraints.maxWidth / tabs.length - 16;
        final direction = Directionality.of(context);
        final labelsFit = labels.every((label) {
          final painter = TextPainter(text: TextSpan(text: label, style: style),
            textDirection: direction, textScaler: scaler)..layout();
          final fits = painter.width <= labelWidth;
          painter.dispose();
          return fits;
        });
        return NavigationBarTheme(
          data: NavigationBarTheme.of(context).copyWith(
            labelTextStyle: WidgetStatePropertyAll(style),
          ),
          child: NavigationBar(
            selectedIndex: index,
            onDestinationSelected: onSelected,
            backgroundColor: AppTheme.primarySurface,
            indicatorColor: AppTheme.lagoonSurface,
            elevation: 0,
            labelBehavior: labelsFit
                ? NavigationDestinationLabelBehavior.alwaysShow
                : NavigationDestinationLabelBehavior.alwaysHide,
            destinations: [
              for (var i = 0; i < tabs.length; i++)
                NavigationDestination(
                  icon: Icon(tabs[i].$3, color: AppTheme.textMuted),
                  selectedIcon: Icon(tabs[i].$4, color: AppTheme.primaryBlue),
                  label: labels[i],
                  tooltip: AppLanguage.text(context, tabs[i].$2),
                ),
            ],
          ),
        );
      }),
    );
  }
}
