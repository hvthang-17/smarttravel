import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';

String routeSourceLabel(String source) => switch (source) {
  'PROVIDER' => 'Chặng đến từ dịch vụ định tuyến',
  'CACHE' => 'Chặng đến từ bộ nhớ đệm',
  'HAVERSINE' => 'Chặng đến ước tính',
  _ => 'Chặng đến chưa có dữ liệu',
};

String routeMetrics(BuildContext context, double? km, int? minutes, String source) {
  if (!['PROVIDER', 'CACHE', 'HAVERSINE'].contains(source) || km == null ||
      !km.isFinite || km < 0 || minutes == null || minutes < 0) {
    return AppLanguage.text(context, 'Chưa có dữ liệu di chuyển');
  }
  final distance = km == 0 ? '0' : km < 0.1 ? '<0.1' : km.toStringAsFixed(1);
  return '$minutes ${AppLanguage.text(context, 'phút')} · $distance km';
}
