import 'dart:math' as math;

import 'package:flutter/material.dart';

class HomeDestinationGrid extends StatelessWidget {
  const HomeDestinationGrid(
      {super.key, required this.count, required this.itemBuilder});

  final int count;
  final IndexedWidgetBuilder itemBuilder;

  @override
  Widget build(BuildContext context) {
    final textScale = MediaQuery.textScalerOf(context).scale(14) / 14;
    return SliverPadding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      sliver: SliverLayoutBuilder(
        builder: (context, constraints) {
          const gap = 14.0;
          final width = constraints.crossAxisExtent;
          final minCardWidth = 156 * math.max(1, textScale);
          final columns = ((width + gap) / (minCardWidth + gap))
              .floor()
              .clamp(1, 4)
              .toInt();
          final cardWidth = (width - (columns - 1) * gap) / columns;
          final cardHeight = math.max(
            110 + 120 * textScale,
            math.min(320.0, cardWidth / 0.68),
          );
          return SliverGrid(
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: columns,
              crossAxisSpacing: gap,
              mainAxisSpacing: 16,
              mainAxisExtent: cardHeight,
            ),
            delegate:
                SliverChildBuilderDelegate(itemBuilder, childCount: count),
          );
        },
      ),
    );
  }
}
