import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Users,
  UserCheck,
  Navigation,
  Info,
  Building2,
  Phone,
  Eye
} from 'lucide-react';
import { AnganwadiCentre, Student, UserProfile } from '../types';
import { useLanguage } from '../context/LanguageContext';

const BELAGAVI_CENTER: [number, number] = [15.835, 74.495];
const BELAGAVI_BOUNDS = {
  minLat: 15.4,
  maxLat: 16.4,
  minLng: 74.1,
  maxLng: 75.2
};

export interface BelagaviCentresMapProps {
  centres: AnganwadiCentre[];
  students?: Student[];
  teachers?: UserProfile[];
  onOpenCentreDetails?: (centre: AnganwadiCentre) => void;
  title?: string;
  subtitle?: string;
}

interface ResolvedCentrePin {
  centre: AnganwadiCentre;
  lat: number;
  lng: number;
  accuracy: 'locality_approximate' | 'verified_address';
  teacherName: string;
  studentCount: number;
  locality: string;
}

function isWithinBelagaviScope(lat: number, lng: number, district?: string): boolean {
  const isBelagaviDistrict = (district || '').trim().toLowerCase() === 'belagavi';
  const inBounds =
    lat >= BELAGAVI_BOUNDS.minLat &&
    lat <= BELAGAVI_BOUNDS.maxLat &&
    lng >= BELAGAVI_BOUNDS.minLng &&
    lng <= BELAGAVI_BOUNDS.maxLng;
  return isBelagaviDistrict && inBounds;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const BelagaviCentresMap: React.FC<BelagaviCentresMapProps> = ({
  centres,
  students = [],
  teachers = [],
  onOpenCentreDetails,
  title,
  subtitle
}) => {
  const { t, formatNumber } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [selectedCentreId, setSelectedCentreId] = useState<string | null>(null);

  const pins: ResolvedCentrePin[] = useMemo(() => {
    return centres
      .map((c): ResolvedCentrePin | null => {
        const lat = c.mapLocation?.lat ?? c.latitude;
        const lng = c.mapLocation?.lng ?? c.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number') return null;
        if (!isWithinBelagaviScope(lat, lng, c.district)) return null;

        const linkedTeacher =
          teachers.find(
            (u) =>
              u.role === 'teacher' &&
              (u.uid === c.assignedTeacherId ||
                u.centreId === c.id ||
                (c.assignedTeachers && c.assignedTeachers.includes(u.uid)))
          ) || null;

        const registeredCount = students.filter((s) => s.centreId === c.id && s.active).length;
        const studentCount = registeredCount > 0 ? registeredCount : c.childrenCount || 0;

        return {
          centre: c,
          lat,
          lng,
          accuracy: c.mapLocation?.accuracy || c.coordinateAccuracy || 'locality_approximate',
          teacherName:
            linkedTeacher?.displayName ||
            c.assignedTeacherName ||
            c.supervisorName ||
            t('common.unknown'),
          studentCount,
          locality: c.locality || c.village || c.taluka
        };
      })
      .filter((p): p is ResolvedCentrePin => p !== null);
  }, [centres, students, teachers, t]);

  const selectedPin = useMemo(
    () => pins.find((p) => p.centre.id === selectedCentreId) || pins[0] || null,
    [pins, selectedCentreId]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: BELAGAVI_CENTER,
      zoom: 12,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    const handleResize = () => {
      map.invalidateSize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Update markers whenever pins, selection, or language changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (pins.length === 0) {
      map.setView(BELAGAVI_CENTER, 12);
      return;
    }

    const bounds = L.latLngBounds([]);

    pins.forEach((pin) => {
      const isSelected = selectedPin?.centre.id === pin.centre.id;
      const isApprox = pin.accuracy === 'locality_approximate';
      const ringColor = isApprox ? '#d97706' : '#047857';
      const fillColor = isSelected ? '#065f46' : isApprox ? '#f59e0b' : '#059669';

      const icon = L.divIcon({
        className: 'belagavi-awc-marker',
        html: `
          <div style="
            display:flex;
            align-items:center;
            justify-content:center;
            width:${isSelected ? 34 : 28}px;
            height:${isSelected ? 34 : 28}px;
            border-radius:9999px;
            background:${fillColor};
            color:#ffffff;
            border:2.5px ${isApprox ? 'dashed' : 'solid'} ${isSelected ? '#ffffff' : ringColor};
            box-shadow:0 3px 10px rgba(0,0,0,0.28);
            font-size:11px;
            font-weight:800;
            font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
          ">${escapeHtml(pin.centre.code.replace('AWC-BGM-', ''))}</div>
        `,
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14]
      });

      const accuracyLabel = isApprox ? t('map.approximatePin') : t('map.verifiedAddress');

      const popupHtml = `
        <div style="min-width:210px;font-family:sans-serif;font-size:12px;line-height:1.45;color:#1c1917;">
          <div style="font-weight:700;font-size:12.5px;color:#064e3b;margin-bottom:2px;">
            ${escapeHtml(pin.centre.name)}
          </div>
          <div style="font-family:monospace;font-size:10.5px;color:#57534e;margin-bottom:6px;">
            ${escapeHtml(pin.centre.code)} • ${escapeHtml(pin.locality)}, ${escapeHtml(pin.centre.district)}
          </div>
          <div style="display:inline-block;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;margin-bottom:6px;background:${isApprox ? '#fef3c7' : '#d1fae5'};color:${isApprox ? '#92400e' : '#065f46'};">
            ${escapeHtml(accuracyLabel)}
          </div>
          <div><strong>${escapeHtml(t('map.assignedTeacher'))}:</strong> ${escapeHtml(pin.teacherName)}</div>
          <div><strong>${escapeHtml(t('map.studentCount'))}:</strong> ${escapeHtml(String(pin.studentCount))}</div>
        </div>
      `;

      const marker = L.marker([pin.lat, pin.lng], { icon })
        .bindPopup(popupHtml)
        .on('click', () => {
          setSelectedCentreId(pin.centre.id);
          if (onOpenCentreDetails) {
            onOpenCentreDetails(pin.centre);
          }
        });

      marker.addTo(layer);
      bounds.extend([pin.lat, pin.lng]);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }
  }, [pins, selectedPin?.centre.id, t, onOpenCentreDetails]);

  const handleFocusPin = (pin: ResolvedCentrePin) => {
    setSelectedCentreId(pin.centre.id);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([pin.lat, pin.lng], 13, { animate: true });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
      {/* Header & Legend */}
      <div className="p-5 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {t('map.regionBadge')}
            </span>
            <span className="text-[11px] font-semibold text-stone-500">
              {formatNumber(pins.length)} {t('map.centresPlotted')}
            </span>
          </div>
          <h3 className="text-base font-bold text-stone-900 mt-1 flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{title || t('map.title')}</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">{subtitle || t('map.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] bg-stone-50 px-3 py-2 rounded-xl border border-stone-200">
          <span className="inline-flex items-center space-x-1.5 text-stone-700 font-medium">
            <span className="w-3 h-3 rounded-full bg-amber-500 border-2 border-dashed border-amber-700 inline-block" />
            <span>{t('map.approximatePin')}</span>
          </span>
          <span className="inline-flex items-center space-x-1.5 text-stone-700 font-medium">
            <span className="w-3 h-3 rounded-full bg-emerald-600 border-2 border-emerald-800 inline-block" />
            <span>{t('map.verifiedAddress')}</span>
          </span>
        </div>
      </div>

      {pins.length === 0 ? (
        <div className="p-8 text-center text-xs text-stone-500 space-y-2">
          <MapPin className="w-8 h-8 text-stone-300 mx-auto" />
          <div className="font-semibold text-stone-700">{t('map.noCoordinates')}</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3">
          {/* Interactive Leaflet Map */}
          <div className="lg:col-span-2 relative min-h-[260px] h-[280px] sm:h-[360px] lg:h-[400px] border-b lg:border-b-0 lg:border-r border-stone-200">
            <div ref={mapContainerRef} className="w-full h-full z-10" />
          </div>

          {/* Centre List & Selected Centre Detail Panel */}
          <div className="p-4 space-y-3 bg-stone-50/60 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center justify-between">
                <span>{t('map.localityList')}</span>
                <span>{formatNumber(pins.length)}</span>
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {pins.map((pin) => {
                  const isActive = selectedPin?.centre.id === pin.centre.id;
                  return (
                    <button
                      key={pin.centre.id}
                      type="button"
                      onClick={() => handleFocusPin(pin)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors ${
                        isActive
                          ? 'bg-emerald-50 border-emerald-500 shadow-2xs'
                          : 'bg-white border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-900 truncate">{pin.centre.name}</span>
                        <span className="font-mono text-[10px] font-bold text-emerald-900 bg-emerald-100 px-1.5 py-0.5 rounded shrink-0">
                          {pin.centre.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 mt-0.5 flex items-center justify-between">
                        <span>
                          {pin.locality}, {pin.centre.district}
                        </span>
                        <span className="font-semibold text-stone-700">
                          {formatNumber(pin.studentCount)} {t('map.childrenShort')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedPin && (
              <div className="bg-white rounded-xl border border-stone-200 p-3.5 space-y-2 text-xs shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-emerald-800">
                      {selectedPin.centre.code}
                    </span>
                    <h4 className="font-bold text-stone-900 leading-snug">
                      {selectedPin.centre.name}
                    </h4>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                      selectedPin.accuracy === 'locality_approximate'
                        ? 'bg-amber-50 text-amber-900 border-amber-200'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    {selectedPin.accuracy === 'locality_approximate'
                      ? t('map.approximateBadge')
                      : t('map.verifiedBadge')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div className="bg-stone-50 p-2 rounded-lg border border-stone-100">
                    <span className="text-stone-400 block">{t('map.assignedTeacher')}</span>
                    <span className="font-semibold text-stone-900 flex items-center space-x-1 mt-0.5">
                      <UserCheck className="w-3 h-3 text-teal-700 shrink-0" />
                      <span className="truncate">{selectedPin.teacherName}</span>
                    </span>
                  </div>
                  <div className="bg-stone-50 p-2 rounded-lg border border-stone-100">
                    <span className="text-stone-400 block">{t('map.studentCount')}</span>
                    <span className="font-bold text-stone-900 flex items-center space-x-1 mt-0.5">
                      <Users className="w-3 h-3 text-amber-700 shrink-0" />
                      <span>{formatNumber(selectedPin.studentCount)}</span>
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-stone-600 space-y-1 pt-1">
                  <div className="flex items-center space-x-1.5">
                    <Building2 className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>
                      {selectedPin.locality}, {selectedPin.centre.taluka},{' '}
                      {selectedPin.centre.district}
                      {selectedPin.centre.pinCode ? ` - ${selectedPin.centre.pinCode}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Navigation className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span className="font-mono text-[10px]">
                      {selectedPin.lat.toFixed(5)}, {selectedPin.lng.toFixed(5)}
                    </span>
                  </div>
                  {selectedPin.centre.contactPhone && (
                    <div className="flex items-center space-x-1.5">
                      <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span className="font-mono">{selectedPin.centre.contactPhone}</span>
                    </div>
                  )}
                  {selectedPin.centre.coordinateSource && (
                    <div className="flex items-start space-x-1.5 text-[10px] text-stone-400">
                      <Info className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>{selectedPin.centre.coordinateSource}</span>
                    </div>
                  )}
                </div>

                {onOpenCentreDetails && (
                  <button
                    type="button"
                    onClick={() => onOpenCentreDetails(selectedPin.centre)}
                    className="w-full mt-1 inline-flex items-center justify-center space-x-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold py-2 px-3 rounded-lg transition-colors text-xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('map.openCentreDetails')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
