import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { CheckCircle2, Loader2, LocateFixed, MapPin, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type PickedLocation = {
  lat: number;
  lng: number;
  address: string | null;
};

const DEFAULT_CENTER: [number, number] = [12.9716, 77.5946];

const markerIcon = L.divIcon({
  className: "pawsos-marker",
  html: `<span style="display:block;width:18px;height:18px;border-radius:50%;background:#ea580c;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

type NominatimResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

type GeocodeResult = {
  address: string | null;
  error: string | null;
};

type ArcGisReverseResponse = {
  address?: {
    Match_addr?: string;
    LongLabel?: string;
  };
};

async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult> {
  const errors: string[] = [];

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${lat}&lon=${lng}`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) {
      errors.push(`Nominatim HTTP ${res.status}`);
    } else {
      const data = (await res.json()) as { display_name?: string };
      if (data.display_name) return { address: data.display_name, error: null };
      errors.push("Nominatim returned no address");
    }
  } catch {
    errors.push("Nominatim request failed");
  }

  try {
    const res = await fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lng},${lat}&f=json&outSR=4326`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) {
      errors.push(`ArcGIS HTTP ${res.status}`);
    } else {
      const data = (await res.json()) as ArcGisReverseResponse;
      const address = data.address?.LongLabel ?? data.address?.Match_addr;
      if (address) return { address, error: null };
      errors.push("ArcGIS returned no address");
    }
  } catch {
    errors.push("ArcGIS request failed");
  }

  return {
    address: null,
    error: `Address lookup unavailable (${errors.join(", ")}). Enter the address manually; your coordinates are still saved.`,
  };
}

function MapClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (event) => onSelect(event.latlng.lat, event.latlng.lng),
  });
  return null;
}

function MapViewport({ value, zoom }: { value: PickedLocation | null; zoom: number | null }) {
  const map = useMap();

  useEffect(() => {
    if (!value) return;
    map.setView([value.lat, value.lng], zoom ?? map.getZoom());
  }, [map, value, zoom]);

  return null;
}

function MapSizeSync() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver.observe(container);
    requestAnimationFrame(() => map.invalidateSize({ pan: false }));

    return () => resizeObserver.disconnect();
  }, [map]);

  return null;
}

export function LocationPicker({
  value,
  onChange,
}: {
  value: PickedLocation | null;
  onChange: (next: PickedLocation | null) => void;
}) {
  const requestSeq = useRef(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"error" | "info">("error");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [focusZoom, setFocusZoom] = useState<number | null>(null);

  const showMessage = useCallback((text: string | null, tone: "error" | "info" = "error") => {
    setMessage(text);
    setMessageTone(tone);
  }, []);

  const applyLocation = useCallback(
    async (lat: number, lng: number, { address = null as string | null } = {}) => {
      requestSeq.current += 1;
      const sequence = requestSeq.current;
      onChange({ lat, lng, address });
      setResolving(true);
      const resolved = await reverseGeocode(lat, lng);
      if (sequence !== requestSeq.current) return;
      setResolving(false);
      onChange({ lat, lng, address: resolved.address });
      if (resolved.error) showMessage(resolved.error);
    },
    [onChange, requestSeq, showMessage],
  );

  async function handleSearch() {
    const query = searchQuery.trim();
    if (!query) return;
    setSearching(true);
    showMessage(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) {
        showMessage("The search service is unavailable. Please click the map instead.");
        return;
      }
      const found = (await res.json()) as NominatimResult[];
      if (found.length === 0) {
        setResults([]);
        showMessage(`No place found for "${query}". Try a nearby street or landmark.`);
        return;
      }
      setResults(found);
      setShowResults(true);
    } catch {
      showMessage("Search failed. Please check your connection and try again.");
    } finally {
      setSearching(false);
    }
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void handleSearch();
    }
  }

  function handleSelectResult(result: NominatimResult) {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setShowResults(false);
    setFocusZoom(16);
    onChange({ lat, lng, address: result.display_name });
    showMessage(`Found: ${result.display_name}`, "info");
  }

  function handleMapSelect(lat: number, lng: number) {
    setShowResults(false);
    setFocusZoom(null);
    void applyLocation(lat, lng);
  }

  function handleMarkerDrag(event: L.DragEndEvent) {
    const position = event.target.getLatLng();
    setFocusZoom(null);
    void applyLocation(position.lat, position.lng);
  }

  function handleUseMyLocation() {
    showMessage(null);
    if (!navigator.geolocation) {
      showMessage("Location is not available on this device. Click the map to pick a spot.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocating(false);
        setFocusZoom(16);
        void applyLocation(latitude, longitude);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          showMessage("Location permission was denied. Click the map to pick the spot instead.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          showMessage("Your location could not be determined. Click the map to pick the spot.");
        } else {
          showMessage("Could not get your location. Try again or click the map.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search for a place, street, or area"
            className="pl-9"
            aria-label="Search for a location"
          />
        </div>
        <Button type="button" variant="outline" size="sm" className="border-paw-line" disabled={searching} onClick={() => void handleSearch()}>
          {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Search
        </Button>
      </div>

      {showResults && results.length > 0 && (
        <ul className="max-h-40 overflow-y-auto rounded-md border border-paw-line bg-card text-sm shadow-sm" role="listbox">
          {results.map((result) => (
            <li key={result.place_id}>
              <button
                type="button"
                onClick={() => handleSelectResult(result)}
                className="w-full px-3 py-2 text-left text-xs leading-5 hover:bg-paw-cream/60"
              >
                {result.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative h-[280px] overflow-hidden rounded-lg border border-paw-line sm:h-[320px]">
        <MapContainer center={DEFAULT_CENTER} zoom={13} scrollWheelZoom={false} className="h-full w-full" style={{ zIndex: 0 }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            maxZoom={19}
            subdomains={["a", "b", "c"]}
            eventHandlers={{
              tileerror: () => {
                setMessage("Map tiles could not be loaded. Please check your connection and try again.");
                setMessageTone("error");
              },
            }}
          />
          <MapClickHandler onSelect={handleMapSelect} />
          <MapViewport value={value} zoom={focusZoom} />
          <MapSizeSync />
          {value && <Marker position={[value.lat, value.lng]} icon={markerIcon} draggable eventHandlers={{ dragend: handleMarkerDrag }} />}
        </MapContainer>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <Button type="button" variant="outline" size="sm" className="border-paw-line" onClick={handleUseMyLocation} disabled={locating}>
          <span className="flex items-center gap-1.5">
            {locating ? <><Loader2 className="size-4 animate-spin" />Locating...</> : <><LocateFixed className="size-4" />Use my current location</>}
          </span>
        </Button>
        {resolving && <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Loader2 className="size-3.5 animate-spin" />Finding address...</span>}
        {value && !resolving && value.address && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <CheckCircle2 className="size-3.5" />
            {value.address}
          </span>
        )}
        {value && !resolving && !value.address && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <MapPin className="size-3.5" />
            Address lookup unavailable — enter the address above
          </span>
        )}
      </div>

      {value && <p className="text-xs leading-5 text-muted-foreground">Drag the marker to fine-tune, or click the map to re-select. This address is saved with your report.</p>}
      {message && (
        <p className={`text-xs font-medium ${messageTone === "error" ? "text-destructive" : "text-muted-foreground"}`} role={messageTone === "error" ? "alert" : undefined}>
          {message}
        </p>
      )}
    </div>
  );
}
