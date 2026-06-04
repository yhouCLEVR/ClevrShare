"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImageIcon, Loader2, X } from "lucide-react";

interface ImagePickerProps {
  articleUrl: string;
  value: string;
  onChange: (url: string) => void;
}

export function ImagePicker({ articleUrl, value, onChange }: ImagePickerProps) {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());

  const fetchImages = async () => {
    if (!articleUrl) {
      setError("Enter an article URL first");
      return;
    }
    setLoading(true);
    setError("");
    setBrokenImages(new Set());
    try {
      const res = await fetch("/api/fetch-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: articleUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to fetch images");
        return;
      }
      setImages(data.images ?? []);
      if ((data.images ?? []).length === 0) {
        setError("No images found on this page");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleImageError = (url: string) => {
    setBrokenImages((prev) => new Set(prev).add(url));
  };

  const handleManualSubmit = () => {
    const trimmed = manualUrl.trim();
    if (trimmed) {
      onChange(trimmed);
      setManualUrl("");
    }
  };

  const visibleImages = images.filter((img) => !brokenImages.has(img));

  return (
    <div className="space-y-3">
      <Label>Cover Image</Label>

      {/* Selected preview */}
      {value && (
        <div className="relative rounded-lg overflow-hidden border border-clevr-cool-gray">
          <img
            src={value}
            alt="Cover preview"
            className="w-full h-40 object-cover"
            onError={() => {
              onChange("");
            }}
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black/80 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Fetch button */}
      {!value && (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchImages}
            disabled={loading || !articleUrl}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <ImageIcon className="h-4 w-4 mr-2" />
            )}
            Fetch Images from URL
          </Button>

          {error && (
            <p className="text-body-sm text-destructive">{error}</p>
          )}

          {/* Image grid */}
          {visibleImages.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {visibleImages.map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => onChange(img)}
                  className="relative rounded-md overflow-hidden border-2 border-transparent hover:border-clevr-medium-teal transition-colors aspect-video"
                >
                  <img
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={() => handleImageError(img)}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Manual URL input */}
          <div className="flex items-center gap-2">
            <Input
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="Or paste an image URL"
              className="flex-1"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleManualSubmit();
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleManualSubmit}
              disabled={!manualUrl.trim()}
            >
              Use
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
