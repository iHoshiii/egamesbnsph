"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getGameConfig, type GameValue } from "@/lib/constants/games";
import {
  countListingTitleWords,
  MAX_DESCRIPTION_CHARS,
  MAX_PRICE_DIGITS,
  MAX_SKINS_DIGITS,
  MAX_TITLE_WORDS,
} from "@/lib/validations/listing";

interface CategoryOption {
  id: string;
  slug: string;
  name: string;
}

interface ListingFieldsProps {
  game: GameValue;
  title: string;
  setTitle: (v: string) => void;
  categoryId: string;
  setCategoryId: (v: string) => void;
  categories: CategoryOption[];
  pricePesos: string;
  setPricePesos: (v: string) => void;
  skinsCount: string;
  setSkinsCount: (v: string) => void;
  collectorLevel: string;
  setCollectorLevel: (v: string) => void;
  highestRank: string;
  setHighestRank: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  errors?: Record<string, string>;
}

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";
const textareaClass =
  "flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function RequiredMark({ filled }: { filled: boolean }) {
  if (filled) return null;
  return <span className="text-destructive" aria-hidden="true"> *</span>;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

export function ListingFields(props: ListingFieldsProps) {
  const gameCfg = getGameConfig(props.game);
  const errs = props.errors ?? {};
  const titleWords = countListingTitleWords(props.title);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="title">Listing Title<RequiredMark filled={Boolean(props.title.trim())} /></Label>
          <span className={`text-xs ${titleWords > MAX_TITLE_WORDS ? "text-destructive" : "text-muted-foreground"}`}>
            {titleWords}/{MAX_TITLE_WORDS} words
          </span>
        </div>
        <Input id="title" value={props.title} onChange={(e) => props.setTitle(e.target.value)} placeholder={gameCfg.titlePlaceholder} />
        <FieldError message={errs.title} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="categoryId">Category<RequiredMark filled={Boolean(props.categoryId)} /></Label>
        <select id="categoryId" value={props.categoryId} onChange={(e) => props.setCategoryId(e.target.value)} className={selectClass}>
          {props.categories.map((cat) => {
            const locked = cat.slug !== "mlbb-accounts";
            return (
              <option key={cat.id} value={cat.id} disabled={locked}>
                {locked ? `${cat.name} (Coming Soon)` : cat.name}
              </option>
            );
          })}
        </select>
        <FieldError message={errs.categoryId} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="pricePesos">Price (PHP)<RequiredMark filled={Boolean(props.pricePesos.trim())} /></Label>
        <Input
          id="pricePesos" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={MAX_PRICE_DIGITS}
          value={props.pricePesos}
          onChange={(e) => props.setPricePesos(e.target.value.replace(/\D/g, "").slice(0, MAX_PRICE_DIGITS))}
          placeholder="e.g. 2500"
        />
        <FieldError message={errs.pricePesos} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="skinsCount">{gameCfg.itemCountLabel}</Label>
        <Input
          id="skinsCount" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={MAX_SKINS_DIGITS}
          value={props.skinsCount}
          onChange={(e) => props.setSkinsCount(e.target.value.replace(/\D/g, "").slice(0, MAX_SKINS_DIGITS))}
          placeholder={gameCfg.itemCountPlaceholder}
        />
        <FieldError message={errs.skinsCount} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="collectorLevel">{gameCfg.tierLabel}</Label>
        <select
          id="collectorLevel"
          value={props.collectorLevel}
          onChange={(e) => props.setCollectorLevel(e.target.value)}
          className={selectClass}
        >
          <option value="" disabled hidden>Select {gameCfg.tierLabel}</option>
          {gameCfg.tiers.map((lvl) => (
            <option key={lvl} value={lvl}>{lvl}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="highestRank">{gameCfg.rankLabel}</Label>
        <select
          id="highestRank"
          value={props.highestRank}
          onChange={(e) => props.setHighestRank(e.target.value)}
          className={selectClass}
        >
          <option value="" disabled hidden>Select {gameCfg.rankLabel}</option>
          {gameCfg.ranks.map((rank) => (
            <option key={rank} value={rank}>{rank}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2 sm:col-span-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="description">Other Info / Details</Label>
          <span className="text-xs text-muted-foreground">
            {props.description.length}/{MAX_DESCRIPTION_CHARS}
          </span>
        </div>
        <textarea
          id="description"
          rows={4}
          maxLength={MAX_DESCRIPTION_CHARS}
          value={props.description}
          onChange={(e) => props.setDescription(e.target.value)}
          placeholder={gameCfg.detailsPlaceholder}
          className={textareaClass}
        />
        <FieldError message={errs.description} />
      </div>
    </div>
  );
}
