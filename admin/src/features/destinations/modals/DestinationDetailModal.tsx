import { t, localizedText } from '../../../core/language';
import { Link } from 'react-router-dom';
import { googleRating, googleReviewCount, smartTravelReviewLabel } from '../destinationContract';
import { formatOpeningHours } from '../formatOpeningHours';
import React, { useEffect } from 'react';
import { DestinationDetailGallery } from './DestinationDetailGallery';
import { Destination } from '../../../types/destination';
import { Category } from '../../../core/categoryApi';
import { formatVndPrice, buildGoogleMapsUrl } from '../destinationUtils';
import {
  MapPinIcon,
  ClockIcon,
  PhoneIcon,
  GlobeIcon,
  StarIcon,
  ExternalLinkIcon,
  PencilIcon,
} from '../../../components/Icons';

interface Props {
  isOpen: boolean;
  destination: Destination | null;
  categoriesList: Category[];
  onClose: () => void;
  onEdit: () => void;
}

export const DestinationDetailModal: React.FC<Props> = ({
  isOpen,
  destination,
  categoriesList,
  onClose,
  onEdit,
}) => {

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !destination) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const mapsUrl = buildGoogleMapsUrl(destination.latitude, destination.longitude);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        zIndex: 1150,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="destination-detail-title"
    >
      <div
        className="destination-modal-panel"
        style={{ width: '640px', maxWidth: '95vw', maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <DestinationDetailGallery destination={destination} categoriesList={categoriesList} onClose={onClose} />

        {/* Modal Content */}
        <div className="destination-modal-body" style={{ padding: '20px 24px' }}>
          {/* Title & Address */}
          <div style={{ marginBottom: '16px' }}>
            <h2 id="destination-detail-title" style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', margin: '0 0 6px 0' }}>
              {localizedText(destination.name, destination.nameEn)}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#475569' }}>
              <MapPinIcon size={14} color="#0077b6" />
              <span>{destination.address || t('TP. Đà Nẵng, Việt Nam')}</span>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '10px',
              marginBottom: '20px',
            }}
          >
            <div style={{ backgroundColor: '#fef3c7', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fde68a' }}>
              <div style={{ fontSize: '11px', color: '#92400e', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <StarIcon size={12} color="#d97706" fill="#f59e0b" />
                <span>Google Maps</span>
              </div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#92400e', marginTop: '2px' }}>
                {googleRating(destination)?.toFixed(1) ?? t('Chưa có')}
                <span style={{ fontSize: '11px', fontWeight: 500, color: '#92400e', marginLeft: '4px' }}>
                  ({googleReviewCount(destination) ?? t('chưa rõ')} lượt)
                </span>
              </div>
            </div>

            <div style={{ backgroundColor: '#f0f9ff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bae6fd' }}>
              <div style={{ fontSize: '11px', color: '#0369a1', fontWeight: 600 }}>SmartTravel</div>
              <div style={{ margin: '4px 0', fontWeight: 600 }}>{t(smartTravelReviewLabel(destination))}</div>
              <Link to={`/reviews?destinationId=${destination.id}`}>{t("Xem đánh giá")}</Link>
            </div>

            <div style={{ backgroundColor: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: '11px', color: '#166534', fontWeight: 600 }}>{t("CHI PHÍ THAM KHẢO")}</div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#15803d', marginTop: '3px' }}>
                {t(formatVndPrice(destination.priceMinVnd, destination.priceMaxVnd))}
              </div>
            </div>

            <div style={{ backgroundColor: '#f0f9ff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bae6fd' }}>
              <div style={{ fontSize: '11px', color: '#0369a1', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ClockIcon size={12} color="#0369a1" />
                <span>{t("GIỜ MỞ CỬA")}</span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#0369a1', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {t(formatOpeningHours(destination.openingHours))}
              </div>
            </div>
          </div>

          {/* Description Section */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#334155', margin: '0 0 6px 0', textTransform: 'uppercase', letterSpacing: '0.3px' }}>{t("Mô tả điểm đến")} </h3>
            <div
              style={{
                fontSize: '13.5px',
                color: '#334155',
                lineHeight: '1.6',
                backgroundColor: '#f8fafc',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
              }}
            >
              {destination.description || t('Chưa có thông tin mô tả chi tiết cho địa điểm này.')}
            </div>
          </div>

          {/* Location & Coordinates Section */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#334155', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.3px' }}>{t("Tọa độ địa lý & Bản đồ")} </h3>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '13px', color: '#0f172a', fontFamily: 'monospace' }}>
                <strong>{t("Vĩ độ:")}</strong> {Number(destination.latitude).toFixed(6)} | <strong>{t("Kinh độ:")}</strong> {Number(destination.longitude).toFixed(6)}
                {destination.osmId && (
                  <span style={{ marginLeft: '10px', color: '#64748b' }}>(OSM: {destination.osmId})</span>
                )}
              </div>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#0077b6',
                  color: '#ffffff',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  boxShadow: '0 1px 2px rgba(0, 119, 182, 0.2)',
                }}
              >
                <span>Xem Google Maps</span>
                <ExternalLinkIcon size={12} color="#ffffff" />
              </a>
            </div>
          </div>

          {/* Contact Details */}
          {(destination.phone || destination.website) && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#334155', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.3px' }}>{t("Thông tin liên hệ")} </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                {destination.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#0f172a' }}>
                    <PhoneIcon size={14} color="#0077b6" />
                    <a href={`tel:${destination.phone}`} style={{ color: '#0077b6', textDecoration: 'none', fontWeight: 500 }}>
                      {destination.phone}
                    </a>
                  </div>
                )}
                {destination.website && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#0f172a' }}>
                    <GlobeIcon size={14} color="#0077b6" />
                    <a href={destination.website} target="_blank" rel="noopener noreferrer" style={{ color: '#0077b6', textDecoration: 'none', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                      {destination.website}
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="destination-modal-footer">
          <button type="button" onClick={onClose} className="destination-btn-cancel">{t("Đóng")} </button>
          <button
            type="button"
            onClick={onEdit}
            className="destination-btn-submit"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <PencilIcon size={14} color="#ffffff" />
            <span>{t("Chỉnh sửa địa điểm này")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
