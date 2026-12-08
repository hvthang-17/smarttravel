import 'package:flutter/material.dart';
import 'package:smarttravel_mobile/core/localization/app_language.dart';
import 'package:smarttravel_mobile/core/theme/app_theme.dart';
import 'package:url_launcher/url_launcher.dart';

class ItineraryMapAttribution extends StatelessWidget {
  const ItineraryMapAttribution({super.key, this.openLink});
  final Future<bool> Function(Uri)? openLink;

  static const esriSources = 'Sources: Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, '
      'Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, '
      '(c) OpenStreetMap contributors, and the GIS User Community';

  Future<void> _open(BuildContext context, String url) async {
    var opened = false;
    try {
      final uri = Uri.parse(url);
      opened = await (openLink?.call(uri) ?? launchUrl(uri, mode: LaunchMode.externalApplication));
    } catch (_) { opened = false; }
    if (!opened && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: AppText('Không thể mở liên kết nguồn bản đồ.')));
    }
  }

  Widget _link(BuildContext context, String label, String url) => TextButton(
    onPressed: () => _open(context, url),
    style: TextButton.styleFrom(foregroundColor: AppTheme.seaDeep, minimumSize: const Size(44, 44),
      padding: const EdgeInsets.symmetric(horizontal: 8)),
    child: Text(label, style: const TextStyle(fontSize: 12, decoration: TextDecoration.underline)),
  );

  Future<void> _details(BuildContext context) => showDialog<void>(context: context, builder: (ctx) => AlertDialog(
    title: const AppText('Nguồn bản đồ và định tuyến'),
    content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Esri World Street Map', style: TextStyle(fontWeight: FontWeight.w600)),
        const SelectableText(esriSources),
        _link(ctx, AppLanguage.text(ctx, 'Thông tin bản đồ Esri'),
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer'),
        const SizedBox(height: 12),
        const AppText('Dịch vụ định tuyến tích hợp: GraphHopper; hỗ trợ OSRM.'),
        const AppText('Dữ liệu tuyến: © OpenStreetMap contributors, ODbL.'),
        _link(ctx, 'GraphHopper', 'https://www.graphhopper.com/attribution/'),
        _link(ctx, '© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'),
        _link(ctx, 'OSRM', 'https://project-osrm.org/'),
      ])),
    actions: [TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const AppText('Đóng'))],
  ));

  @override
  Widget build(BuildContext context) => Material(color: AppTheme.surfaceCard,
    child: SafeArea(top: false, child: Wrap(alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center, children: [
        _link(context, 'Powered by Esri', 'https://www.esri.com/'),
        IconButton(onPressed: () => _details(context), icon: const Icon(Icons.info_outline),
          tooltip: AppLanguage.text(context, 'Nguồn bản đồ và định tuyến')),
        _link(context, 'GraphHopper', 'https://www.graphhopper.com/attribution/'),
        _link(context, '© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'),
      ])),
  );
}
