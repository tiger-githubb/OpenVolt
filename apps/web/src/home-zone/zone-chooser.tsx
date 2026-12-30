import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@openvolt/ui/components/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@openvolt/ui/components/item";
import { Label } from "@openvolt/ui/components/label";
import { Map, Search } from "lucide-react";
import { type Ref, useRef, useState } from "react";

import { useArrivalFocus } from "../arrival-focus";
import { PanelTitle } from "../panel-title";
import { describePlace, texts } from "../texts";
import { PositionChoice } from "./position-choice";
import { searchZones } from "./search-zones";

type ZoneChooserProps = {
  /** Définir sa zone, ou seulement en consulter une autre. */
  purpose: "home" | "visit";
  /** Ma zone, où l'on peut revenir. À la première visite, il faut choisir. */
  homeZone: Zone | null | undefined;
  takesFocus: boolean;
  onChoose: (zone: Zone) => void;
  onBackHome: () => void;
};

export function ZoneChooser(props: ZoneChooserProps) {
  const { purpose, homeZone, takesFocus, onChoose, onBackHome } = props;
  const { title, searchLabel, mapHint } = texts.homeZone.purposes[purpose];
  const isVisit = purpose === "visit";
  const [query, setQuery] = useState("");
  /** Sur téléphone, le panneau prend tout l'écran pour rester au-dessus du clavier. */
  const [isSearching, setIsSearching] = useState(false);
  // On vient de demander une recherche : le champ est prêt à recevoir le nom.
  const searchRef = useArrivalFocus<HTMLInputElement>({ takesFocus: isVisit });
  const resultsRef = useRef<HTMLUListElement>(null);
  const results = searchZones(query);

  return (
    <form
      role="search"
      data-searching={isSearching || undefined}
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        // Ferme le clavier du téléphone et mène au premier résultat.
        resultsRef.current?.querySelector("button")?.focus();
      }}
    >
      <PanelTitle takesFocus={takesFocus && !isVisit}>{title}</PanelTitle>
      <Label htmlFor="zone-search">{searchLabel}</Label>
      <InputGroup>
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          ref={searchRef}
          id="zone-search"
          type="search"
          placeholder={texts.homeZone.searchExample}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          onFocus={() => {
            setIsSearching(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
      </InputGroup>
      <ZoneResults ref={resultsRef} results={results} onChoose={onChoose} />
      {/* Reste monté : une recherche de position en cours continue. */}
      <div className={results ? "hidden" : "flex flex-col gap-3"}>
        <PositionChoice onChoose={onChoose} />
        <p className={isSearching ? "max-sm:hidden" : ""}>{mapHint}</p>
      </div>
      {isSearching ? (
        <Button
          variant="outline"
          className="sm:hidden"
          onClick={() => {
            setQuery("");
            setIsSearching(false);
          }}
        >
          <Map aria-hidden data-icon="inline-start" />
          {texts.homeZone.showMap}
        </Button>
      ) : null}
      {homeZone ? (
        <Button variant="ghost" onClick={onBackHome}>
          {isVisit
            ? texts.zoneStatus.backHome
            : texts.homeZone.keep(homeZone.name)}
        </Button>
      ) : null}
    </form>
  );
}

type ZoneResultsProps = {
  ref: Ref<HTMLUListElement>;
  results: Zone[] | undefined;
  onChoose: (zone: Zone) => void;
};

function ZoneResults({ ref, results, onChoose }: ZoneResultsProps) {
  const count = results?.length ?? 0;
  return (
    <>
      <p role="status" className={results && count === 0 ? "" : "sr-only"}>
        {results ? texts.homeZone.countResults(count) : null}
      </p>
      {results && count > 0 ? (
        <ul
          ref={ref}
          aria-label={texts.homeZone.results}
          className="-mx-3 flex flex-col"
        >
          {results.map((zone) => (
            <li key={zone.id}>
              <Item
                render={<button type="button" />}
                onClick={() => {
                  onChoose(zone);
                }}
              >
                <ItemContent>
                  <ItemTitle>{zone.name}</ItemTitle>
                  <ItemDescription>{describePlace(zone)}</ItemDescription>
                </ItemContent>
              </Item>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
