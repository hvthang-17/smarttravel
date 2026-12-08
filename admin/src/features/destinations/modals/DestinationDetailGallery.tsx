import { useState, useEffect, useMemo } from 'react';
import { t, localizedText } from '../../../core/language';
import { resolveImageUrl, type Category } from '../../../core/categoryApi';
import type { Destination } from '../../../types/destination';
import { getCategoryMeta } from '../destinationUtils';
import { XIcon, CheckCircleIcon, EyeOffIcon } from '../../../components/Icons';

interface Props { destination: Destination; categoriesList: Category[]; onClose: () => void }
export function DestinationDetailGallery({ destination, categoriesList, onClose }: Props) {
  const [activeImgUrl, setActiveImgUrl] = useState<string>('');
  // Sync active image with destination
  useEffect(() => {
    if (destination) {
      setActiveImgUrl(destination.imageUrl || (destination.subImages && destination.subImages[0]) || '');
    }
  }, [destination]);

  const allGalleryImages = useMemo(() => {
    if (!destination) return [];
    const list: string[] = [];
    if (destination.imageUrl) list.push(destination.imageUrl);
    if (destination.subImages) {
      destination.subImages.forEach((url) => {
        if (url && !list.includes(url)) list.push(url);
      });
    }
    return list;
  }, [destination]);

  const meta = getCategoryMeta(destination.category, categoriesList);
  const destCode = destination.id == null ? 'Chưa có ID' : `#DEST-${String(destination.id).padStart(3, '0')}`;
  const CategoryIcon = meta.Icon;
  const isActive = destination.status === 'ACTIVE';
  const currentDisplayUrl = resolveImageUrl(activeImgUrl || destination.imageUrl);
  return (<>
        {/* Banner Cover Image or Fallback */}
        <div style={{ position: 'relative', width: '100%', height: '190px', backgroundColor: '#0f172a', overflow: 'hidden', flexShrink: 0 }}>
          {currentDisplayUrl ? (
            <img
              src={currentDisplayUrl}
              alt={localizedText(destination.name, destination.nameEn)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9, transition: 'opacity 0.2s ease' }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: meta.bg,
              }}
            >
              <CategoryIcon size={56} color={meta.color} />
            </div>
          )}

          {/* Close button on banner */}
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Đóng cửa sổ chi tiết")}
            className="btn-action-touch"
            style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              color: '#ffffff',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background-color 0.15s',
            }}
          >
            <XIcon size={16} />
          </button>

          {/* Badges on banner */}
          <div
            style={{
              position: 'absolute',
              bottom: '12px',
              left: '16px',
              right: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#ffffff',
                  color: meta.color,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                }}
              >
                <CategoryIcon size={13} color={meta.color} />
                <span>{t(meta.label)}</span>
              </span>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: isActive ? '#ecfdf5' : '#f1f5f9',
                  color: isActive ? '#15803d' : '#334155',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                }}
              >
                {isActive ? <CheckCircleIcon size={13} color="#15803d" /> : <EyeOffIcon size={13} color="#334155" />}
                <span>{isActive ? 'Đang hoạt động' : t('Tạm ẩn')}</span>
              </span>
            </div>

            <span
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                color: '#ffffff',
                padding: '3px 8px',
                borderRadius: '6px',
                fontSize: '11.5px',
                fontFamily: 'monospace',
                fontWeight: 600,
              }}
            >
              {destCode}
            </span>
          </div>
        </div>

        {/* Thumbnail Strip if multi-images exist */}
        {allGalleryImages.length > 1 && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              padding: '8px 16px',
              backgroundColor: '#0f172a',
              overflowX: 'auto',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              flexShrink: 0,
            }}
          >
            {allGalleryImages.map((img, i) => {
              const isSelected = (activeImgUrl || destination.imageUrl) === img;
              const isMain = img === destination.imageUrl;
              const thumbUrl = resolveImageUrl(img);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImgUrl(img)}
                  aria-label={`Xem ảnh ${isMain ? 'chính' : i + 1}`}
                  style={{
                    width: '54px',
                    height: '42px',
                    borderRadius: '6px',
                    border: isSelected ? '2px solid #38bdf8' : '1px solid rgba(255,255,255,0.25)',
                    overflow: 'hidden',
                    padding: 0,
                    cursor: 'pointer',
                    position: 'relative',
                    opacity: isSelected ? 1 : 0.6,
                    flexShrink: 0,
                    transition: 'all 0.15s ease',
                    backgroundColor: '#1e293b',
                  }}
                  title={isMain ? 'Ảnh chính' : `Ảnh phụ ${i}`}
                >
                  <img src={thumbUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {isMain && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '2px',
                        left: '2px',
                        backgroundColor: '#f59e0b',
                        color: '#ffffff',
                        fontSize: '8px',
                        fontWeight: 700,
                        padding: '1px 3px',
                        borderRadius: '2px',
                        lineHeight: 1,
                      }}
                    >{t("Bìa")} </span>
                  )}
                </button>
              );
            })}
          </div>
        )}


  </>);
}
