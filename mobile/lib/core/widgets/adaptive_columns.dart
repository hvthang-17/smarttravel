import 'package:flutter/material.dart';

class AdaptiveColumns extends StatelessWidget {
  const AdaptiveColumns({
    super.key,
    required this.minColumnWidth,
    required this.maxColumns,
    required this.children,
    this.gap = 12,
  });

  final double minColumnWidth;
  final int maxColumns;
  final List<Widget> children;
  final double gap;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, constraints) {
      final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
      final width = constraints.maxWidth;
      final cols = ((width + gap) / (minColumnWidth * scale + gap))
          .floor().clamp(1, maxColumns).toInt();
      final itemWidth = (width - gap * (cols - 1)) / cols;
      return Wrap(
        spacing: gap,
        runSpacing: gap,
        children: [for (final child in children) SizedBox(width: itemWidth, child: child)],
      );
    });
  }
}
