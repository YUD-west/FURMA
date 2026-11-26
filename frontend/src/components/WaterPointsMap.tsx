import { EthiopiaInteractiveMap } from './EthiopiaMap/EthiopiaInteractiveMap';
import type { WaterPoint } from '../types';

interface WaterPointsMapProps {
  waterPoints?: WaterPoint[];
  onSelectLocation?: (loc: {
    lat: number;
    lng: number;
    formattedAddress: string;
    hierarchy: any;
  }) => void;
}

export function WaterPointsMap({ waterPoints, onSelectLocation }: WaterPointsMapProps) {
  return (
    <EthiopiaInteractiveMap
      initialWaterPoints={waterPoints}
      onSelectLocation={onSelectLocation}
      height="clamp(360px, 55vh, 580px)"
    />
  );
}
