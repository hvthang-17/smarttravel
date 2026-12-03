import { t } from '../../core/language';
import { CheckIcon } from '../../components/Icons';
import { PRESET_ICONS, PRESET_COLORS } from './categoryIcons';

interface Props {
  selectedIcon: string;
  colorHex: string;
  setSelectedIcon: (value: string) => void;
  setColorHex: (value: string) => void;
}

export function CategoryAppearanceFields({ selectedIcon, colorHex, setSelectedIcon, setColorHex }: Props) {
  return <>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.5rem' }}>{t("Chọn biểu tượng nhận diện (Icon)")} </label>
              <div className="category-icon-picker-grid">
                {PRESET_ICONS.map((item) => {
                  const isSelected = selectedIcon === item.id;
                  const IconComp = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIcon(item.id)}
                      title={item.label}
                      className="category-icon-btn"
                      style={{
                        border: isSelected ? `2px solid ${colorHex}` : '1px solid #E2E8F0',
                        backgroundColor: isSelected ? '#F0F9FF' : '#F8FAFC',
                      }}
                    >
                      <IconComp size={20} color={isSelected ? colorHex : '#64748B'} />
                      <span
                        style={{
                          fontSize: '0.6875rem',
                          color: isSelected ? '#0369A1' : '#64748B',
                          fontWeight: isSelected ? 600 : 400,
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '100%',
                        }}
                      >
                        {item.id}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.5rem' }}>{t("Chọn màu sắc đại diện (Color HEX)")} </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {PRESET_COLORS.map((c) => {
                  const isSelected = colorHex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setColorHex(c.hex)}
                      title={c.label}
                      style={{
                        width: '2.25rem',
                        height: '2.25rem',
                        borderRadius: '9999px',
                        backgroundColor: c.hex,
                        border: isSelected ? '3px solid #0F172A' : '2px solid #FFFFFF',
                        boxShadow: isSelected ? '0 0 0 2px rgba(0,0,0,0.1)' : '0 1px 3px rgba(0,0,0,0.1)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        outline: 'none',
                      }}
                    >
                      {isSelected && <CheckIcon size={14} color="#FFFFFF" />}
                    </button>
                  );
                })}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    marginLeft: 'auto',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#F8FAFC',
                  }}
                >
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    style={{
                      width: '1.75rem',
                      height: '1.75rem',
                      padding: 0,
                      border: 'none',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                      backgroundColor: 'transparent',
                    }}
                  />
                  <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 600, color: '#334155' }}>
                    {colorHex.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
  </>;
}
