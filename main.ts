import { Plugin, requestUrl } from 'obsidian';

export default class MtgAutolinkPlugin extends Plugin {
    // Cache na adresy URL obrazków, żeby nie pytać Scryfall dwa razy o to samo
    private cardCache: Record<string, string> = {};
    private tooltipEl: HTMLElement | null = null;

    async onload() {
        console.log('Ładowanie wtyczki MTG Autolink...');

        // 1. Rejestracja procesora Markdown (dla widoku czytania)
        this.registerMarkdownPostProcessor((element, context) => {
            // Szukamy tekstu pasującego do wzorca [mtg: Nazwa Karty]
            const regex = /\[mtg:\s*([^\]]+)\]/g;

            // Przeszukujemy elementy tekstowe w wyrenderowanym dokumencie
            const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null);
            let textNode;
            const nodesToReplace: { node: Text; matches: RegExpExecArray[] }[] = [];

            while ((textNode = walk.nextNode() as Text)) {
                let match;
                const matches = [];
                // Reset regex index
                regex.lastIndex = 0;
                while ((match = regex.exec(textNode.nodeValue || '')) !== null) {
                    matches.push(match);
                }
                if (matches.length > 0) {
                    nodesToReplace.push({ node: textNode, matches });
                }
            }

            // Podmieniamy węzły tekstowe na linki HTML
            for (const item of nodesToReplace) {
                const { node, matches } = item;
                const parent = node.parentNode;
                if (!parent) continue;

                let lastIndex = 0;
                const fragment = document.createDocumentFragment();
                const text = node.nodeValue || '';

                for (const match of matches) {
                    // Dodaj tekst przed dopasowaniem
                    if (match.index > lastIndex) {
                        fragment.appendChild(document.createTextNode(text.substring(lastIndex, match.index)));
                    }

                    const cardName = match[1].trim();

                    // Tworzymy element linku
                    const linkEl = document.createElement('a');
                    linkEl.textContent = cardName;
                    linkEl.href = `https://scryfall.com/search?q=${encodeURIComponent(cardName)}`;
                    linkEl.addClass('mtg-card-link');
                    linkEl.setAttribute('data-card-name', cardName);

                    // Rejestrujemy zdarzenia najechania myszką
                    this.registerDomEvent(linkEl, 'mouseenter', (e) => this.showTooltip(e, linkEl, cardName));
                    this.registerDomEvent(linkEl, 'mousemove', (e) => this.positionTooltip(e));
                    this.registerDomEvent(linkEl, 'mouseleave', () => this.hideTooltip());

                    fragment.appendChild(linkEl);
                    lastIndex = match.index + match[0].length;
                }

                // Dodaj resztę tekstu
                if (lastIndex < text.length) {
                    fragment.appendChild(document.createTextNode(text.substring(lastIndex)));
                }

                parent.replaceChild(fragment, node);
            }
        });
    }

    // 2. Pobieranie danych z Scryfall API przy użyciu wbudowanego w Obsidian requestUrl
    async getCardImageUrl(cardName: string): Promise<string | null> {
        if (this.cardCache[cardName]) {
            return this.cardCache[cardName];
        }

        // Zmieniamy exact= na fuzzy= dla większej elastyczności wyszukiwania
        const url = `https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(cardName)}`;
        
        // Dodajemy log, żebyś w konsoli widział dokładny link i mógł w niego kliknąć w celach testowych
        // console.log(`[MTG Plugin] Wywołuję API Scryfall dla: "${cardName}" -> URL: ${url}`);

        try {
            const response = await requestUrl({
                url: url,
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    // Scryfall prosi o unikalny User-Agent, aby wiedzieć, kto pyta o dane
                    'User-Agent': 'ObsidianMtgAutolinkPlugin/1.0 (Kontakt: TwojNick Lub Email)'
                }
            });
            
            if (response.status === 200) {
                const data = response.json;
                // Obsługa kart jednostronnych oraz dwustronnych (transform)
                const imageUrl = data.image_uris?.normal || data.card_faces?.[0]?.image_uris?.normal;
                if (imageUrl) {
                    this.cardCache[cardName] = imageUrl;
                    return imageUrl;
                }
            }
        } catch (error) {
            console.error(`[MTG Plugin] Nie udało się przetworzyć zapytania dla: ${cardName}.`, error);
        }
        return null;
    }

    // 3. Logika wyświetlania Tooltipa
    async showTooltip(event: MouseEvent, targetEl: HTMLElement, cardName: string) {
        this.hideTooltip(); // Na wypadek, gdyby jakiś stary został

        // Tworzymy kontener tooltipa
        this.tooltipEl = document.body.createDiv({ cls: 'mtg-card-tooltip' });
        this.tooltipEl.setText('Ładowanie grafiki...');
        
        // Pozycjonowanie tooltipa blisko kursora
        this.positionTooltip(event);

        // Pobieramy obrazek
        const imageUrl = await this.getCardImageUrl(cardName);

        if (imageUrl && this.tooltipEl) {
            this.tooltipEl.empty();
            const img = this.tooltipEl.createEl('img');
            img.src = imageUrl;
            img.style.maxWidth = '350px'; // Szerokość tooltipa
            img.style.display = 'block';
        } else if (this.tooltipEl) {
            this.tooltipEl.setText('Nie znaleziono karty.');
        }
    }

    positionTooltip(event: MouseEvent) {
        if (!this.tooltipEl) return;
        // Proste pozycjonowanie: 15px w prawo i w dół od kursora
        this.tooltipEl.style.position = 'fixed';
        this.tooltipEl.style.left = `${event.clientX + 15}px`;
        this.tooltipEl.style.top = `${event.clientY + 15}px`;
        this.tooltipEl.style.zIndex = '10002';
    }

    hideTooltip() {
        if (this.tooltipEl) {
            this.tooltipEl.remove();
            this.tooltipEl = null;
        }
    }

    onunload() {
        this.hideTooltip();
    }
}