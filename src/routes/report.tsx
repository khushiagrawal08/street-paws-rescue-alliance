import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Loader2, LocateFixed, MapPin, PawPrint, UploadCloud, X } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/report")({
  beforeLoad: requireAuth(),
  head: () => ({ meta: [
    { title: "Report an animal in need | PawSOS" },
    { name: "description", content: "Share an animal's location and condition to alert nearby PawSOS responders." },
    { property: "og:title", content: "Report an animal in need | PawSOS" },
    { property: "og:description", content: "Send a clear, local call for help to rescuers and volunteers." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ReportPage,
});

const urgencyToPriority: Record<string, "urgent" | "high" | "normal"> = {
  "Immediate danger": "urgent",
  "Needs help soon": "high",
  "Safe but needs care": "normal",
};

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type SubmittedReport = {
  reportId: string;
  location: string;
};

type PhotoState = {
  file: File;
  previewUrl: string;
};

function validatePhotoFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeOk = ALLOWED_MIME_TYPES.includes(file.type);
  const extOk = ACCEPTED_EXTENSIONS.includes(ext);
  if (!mimeOk && !extOk) {
    return "Please choose a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "That image is larger than 5 MB. Please choose a smaller photo.";
  }
  return null;
}

function ReportPage() {
  const { user } = useAuth();
  const [submitted, setSubmitted] = useState<SubmittedReport | null>(null);
  const [location, setLocation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState<PhotoState | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoRef = useRef<PhotoState | null>(null);

  useEffect(() => {
    photoRef.current = photo;
  }, [photo]);

  useEffect(() => {
    return () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current.previewUrl);
    };
  }, []);

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    setPhotoError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validatePhotoFile(file);
    if (validationError) {
      setPhotoError(validationError);
      event.target.value = "";
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return { file, previewUrl };
    });
  }

  function handleRemovePhoto() {
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setPhotoError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleUseMyLocation() {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError("Location is not available on this device.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ lat: latitude, lng: longitude });
        if (!location) {
          setLocation(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        }
        setLocationError(null);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError("Location permission was denied. You can enter the location manually below.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setLocationError("Your location could not be determined. Please enter the location manually.");
        } else {
          setLocationError("Could not get your location. Please try again or enter it manually.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    if (!user) {
      setError("You must be signed in to submit a report.");
      setLoading(false);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const animalType = String(formData.get("animalType") ?? "");
    const urgency = String(formData.get("urgency") ?? "");
    const description = String(formData.get("description") ?? "");
    const locationValue = String(formData.get("location") ?? "");
    const phone = String(formData.get("phone") ?? "");
    const photoFile = photo?.file ?? null;

    let imageUrl: string | null = null;

    try {
      if (photoFile) {
        const detectedExt = photoFile.name.split(".").pop()?.toLowerCase() ?? "";
        const fileExt = ACCEPTED_EXTENSIONS.includes(detectedExt)
          ? detectedExt
          : MIME_TO_EXTENSION[photoFile.type] ?? "jpg";
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        const contentType = photoFile.type === "image/jpg" ? "image/jpeg" : (photoFile.type || "image/jpeg");
        const { error: uploadError } = await supabase.storage
          .from("report-photos")
          .upload(fileName, photoFile, {
            cacheControl: "3600",
            contentType,
            upsert: false,
          });

        if (uploadError) {
            throw new Error(
              uploadError.message.includes("mime") || uploadError.message.includes("size")
                ? "That photo could not be uploaded. Please use a JPEG, PNG, or WebP image under 5 MB."
                : "Photo upload failed. Please try again.",
            );
        }

        const { data: publicUrlData } = supabase.storage
          .from("report-photos")
          .getPublicUrl(fileName);

        imageUrl = publicUrlData.publicUrl;
      }

      const { data: insertData, error: insertError } = await supabase
        .from("rescue_requests")
        .insert({
          reporter_id: user.id,
          animal_type: animalType,
          condition: urgency,
          description,
          location: locationValue,
          image_url: imageUrl,
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
          priority: urgencyToPriority[urgency] ?? "normal",
          status: "open",
        })
        .select("id, location")
        .single();

      if (insertError) throw new Error("Could not submit your report. Please try again.");

      const { error: phoneError } = await supabase
        .from("profiles")
        .update({ phone })
        .eq("id", user.id);

      if (phoneError) throw new Error("Could not save your phone number. Please try again.");

      setSubmitted({
        reportId: insertData.id.slice(0, 8).toUpperCase(),
        location: insertData.location || locationValue,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      if (message.includes("Failed to fetch") || message.includes("network")) {
        setError("Connection problem. Please check your internet and try again.");
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Back to home</Link>
        {submitted ? <section className="mx-auto max-w-2xl py-14 text-center sm:py-20" aria-live="polite"><span className="mx-auto grid size-16 place-items-center rounded-full bg-paw-sage/55 text-primary"><CheckCircle2 className="size-8" /></span><p className="mt-6 text-xs font-bold uppercase tracking-normal text-primary">Report received</p><h1 className="mt-2 text-4xl font-semibold">Thank you for showing up.</h1><p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted-foreground">Your report has been sent to nearby PawSOS responders. You can follow updates as help arrives.</p><div className="mx-auto mt-7 max-w-sm rounded-lg border border-paw-line bg-card p-5 text-left"><p className="text-xs font-bold text-muted-foreground">REPORT ID</p><p className="mt-1 font-display text-2xl font-semibold">PS-{submitted.reportId}</p><p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4" />{submitted.location}</p></div><div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><Button asChild><Link to="/dashboard">View on my dashboard</Link></Button><Button variant="outline" onClick={() => { handleRemovePhoto(); setSubmitted(null); }}>Make another report</Button></div></section> : (
          <div className="mx-auto grid max-w-6xl gap-10 py-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16 lg:py-12">
            <section className="lg:pt-6"><p className="text-xs font-bold uppercase tracking-normal text-primary">Help starts here</p><h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">Tell us what you saw.</h1><p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">A few details help nearby responders understand what's needed and get there prepared.</p><div className="mt-8 flex items-start gap-3 rounded-lg bg-paw-cream p-4"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-primary"><PawPrint className="size-4" /></span><p className="text-sm leading-6 text-muted-foreground">If the animal is in immediate danger, stay nearby only if it's safe for you.</p></div><div className="mt-8 hidden rounded-lg border border-paw-line bg-card p-5 sm:block"><p className="text-xs font-bold uppercase tracking-normal text-primary">What happens next</p><ol className="mt-4 space-y-3 text-sm text-muted-foreground"><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">1</span>Nearby rescuers see the report.</li><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">2</span>A volunteer coordinates the next step.</li><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">3</span>You can follow updates as help arrives.</li></ol></div></section>
            <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-paw-line bg-card p-5 sm:p-7">
              <div className="grid gap-5 sm:grid-cols-2"><label className="space-y-1.5 text-sm font-semibold">Animal type<select name="animalType" required defaultValue="" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"><option value="" disabled>Choose type</option><option>Dog</option><option>Cat</option><option>Bird</option><option>Other / unsure</option></select></label><label className="space-y-1.5 text-sm font-semibold">How urgent is it?<select name="urgency" required defaultValue="" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"><option value="" disabled>Choose urgency</option><option>Immediate danger</option><option>Needs help soon</option><option>Safe but needs care</option></select></label></div>
              <label className="block space-y-1.5 text-sm font-semibold">Where is the animal?<span className="relative block"><Input value={location} onChange={(event) => setLocation(event.target.value)} name="location" placeholder="Street, landmark, or neighborhood" required className="pr-12" /><MapPin className="absolute right-3 top-2.5 size-4 text-muted-foreground" /></span></label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <Button type="button" variant="outline" size="sm" className="border-paw-line" onClick={handleUseMyLocation} disabled={locating}><span className="flex items-center gap-1.5">{locating ? <><Loader2 className="size-4 animate-spin" />Locating...</> : <><LocateFixed className="size-4" />Use my GPS location</>}</span></Button>
                {coords && <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary"><CheckCircle2 className="size-3.5 text-primary" />GPS detected: {coords.lat.toFixed(4)}°, {coords.lng.toFixed(4)}°</span>}
              </div>
              {coords && !locationError && <p className="text-xs font-medium text-muted-foreground">Coordinates saved with your report. You can also add a street name above to help responders.</p>}
              {locationError && <p className="text-xs font-medium text-destructive">{locationError}</p>}
              <label className="block space-y-1.5 text-sm font-semibold">What's happening?<Textarea name="description" placeholder="Describe the animal's condition and anything responders should know." rows={4} required /></label>
              <div className="space-y-2">
                <span className="block text-sm font-semibold">Add a photo <span className="font-normal text-muted-foreground">(optional, up to 5 MB)</span></span>
                {photo ? (
                  <div className="relative overflow-hidden rounded-md border border-paw-line">
                    <img src={photo.previewUrl} alt="Selected photo preview" className="h-48 w-full object-cover" />
                    <div className="flex items-center justify-between gap-2 bg-card px-3 py-2">
                      <p className="truncate text-xs font-medium text-muted-foreground">{photo.file.name} · {(photo.file.size / 1024 / 1024).toFixed(1)} MB</p>
                      <div className="flex shrink-0 gap-2">
                        <Button type="button" variant="outline" size="sm" className="h-7 border-paw-line px-2 text-xs" onClick={() => fileInputRef.current?.click()}>Replace</Button>
                        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={handleRemovePhoto}><X className="size-3.5" /> Remove</Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-paw-line bg-background px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"><UploadCloud className="size-5" />Choose a JPEG, PNG, or WebP<input ref={fileInputRef} type="file" accept=".jpg,.jpeg,image/jpeg,.png,image/png,.webp,image/webp" className="sr-only" onChange={handlePhotoChange} /></label>
                )}
              </div>
              {photoError && <p className="text-xs font-medium text-destructive">{photoError}</p>}
              <label className="block space-y-1.5 text-sm font-semibold">Your phone number<Input name="phone" type="tel" autoComplete="tel" placeholder="For responders to reach you" required /></label>
              {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</div>}
              <Button type="submit" size="lg" disabled={loading} className="h-12 w-full bg-accent text-accent-foreground hover:bg-accent/90">{loading ? "Sending report..." : <>Send rescue report <PawPrint /></>}</Button>
              <p className="text-center text-xs text-muted-foreground">Your report will be sent to nearby responders and saved to your account.</p>
            </form>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
