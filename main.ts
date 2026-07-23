import { Plugin, requestUrl } from 'obsidian';

export default class MtgAutolinkPlugin extends Plugin {
    private cardCache: Record<string, string> = {};
    private tooltipEl: HTMLElement | null = null;

    private parseCardQuery(rawQuery: string): { cardName: string; setCode?: string } {
        const [rawCardName, rawSetCode] = rawQuery.split('|', 2).map((part) => part.trim());

        if (!rawCardName) {
            return { cardName: rawQuery.trim() };
        }

        const normalizedSetCode = rawSetCode?.toLowerCase();
        const setCode = normalizedSetCode && /^[a-z0-9]+$/.test(normalizedSetCode)
            ? normalizedSetCode
            : undefined;

        return { cardName: rawCardName, setCode };
    }

    async onload() {
        console.log('Ładowanie wtyczki MTG Autolink...');

        this.registerMarkdownPostProcessor((element, context) => {
            const regex = /\[mtg:\s*([^\]]+)\]/g;

            const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null);
            let textNode;
            const nodesToReplace: { node: Text; matches: RegExpExecArray[] }[] = [];

            while ((textNode = walk.nextNode() as Text)) {
                let match;
                const matches = [];
                
                regex.lastIndex = 0;
                while ((match = regex.exec(textNode.nodeValue || '')) !== null) {
                    matches.push(match);
                }
                if (matches.length > 0) {
                    nodesToReplace.push({ node: textNode, matches });
                }
            }

            for (const item of nodesToReplace) {
                const { node, matches } = item;
                const parent = node.parentNode;
                if (!parent) continue;

                let lastIndex = 0;
                const fragment = document.createDocumentFragment();
                const text = node.nodeValue || '';

                for (const match of matches) {
                    if (match.index > lastIndex) {
                        fragment.appendChild(document.createTextNode(text.substring(lastIndex, match.index)));
                    }

                    const { cardName, setCode } = this.parseCardQuery(match[1].trim());

                    const linkEl = document.createElement('a');
                    linkEl.textContent = cardName;
                    linkEl.href = `https://scryfall.com/search?q=${encodeURIComponent(cardName)}`;
                    linkEl.addClass('mtg-card-link');
                    linkEl.setAttribute('data-card-name', cardName);
                    if (setCode) {
                        linkEl.setAttribute('data-card-set', setCode);
                    }

                    this.registerDomEvent(linkEl, 'mouseenter', (e) => this.showTooltip(e, linkEl, cardName, setCode));
                    this.registerDomEvent(linkEl, 'mousemove', (e) => this.positionTooltip(e));
                    this.registerDomEvent(linkEl, 'mouseleave', () => this.hideTooltip());

                    fragment.appendChild(linkEl);
                    lastIndex = match.index + match[0].length;
                }

                if (lastIndex < text.length) {
                    fragment.appendChild(document.createTextNode(text.substring(lastIndex)));
                }

                parent.replaceChild(fragment, node);
            }
        });
    }

    async getCardImageUrl(cardName: string, setCode?: string): Promise<string | null> {
        const cacheKey = `${cardName.toLowerCase()}|${(setCode || '').toLowerCase()}`;
        if (this.cardCache[cacheKey]) {
            return this.cardCache[cacheKey];
        }

        const params = new URLSearchParams({ fuzzy: cardName });
        if (setCode) {
            params.set('set', setCode);
        }
        const url = `https://api.scryfall.com/cards/named?${params.toString()}`;

        try {
            const response = await requestUrl({
                url: url,
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'User-Agent': 'ObsidianMtgAutolinkPlugin/1.0 (Kontakt: @norbat-dev)'
                }
            });
            
            if (response.status === 200) {
                const data = response.json;
                // Obsługa kart jednostronnych oraz dwustronnych (transform)
                const imageUrl = data.image_uris?.normal || data.card_faces?.[0]?.image_uris?.normal;
                if (imageUrl) {
                    this.cardCache[cacheKey] = imageUrl;
                    return imageUrl;
                }
            }
        } catch (error) {
            console.error(`[MTG Plugin] Nie udało się przetworzyć zapytania dla: ${cardName}.`, error);
        }
        return null;
    }
    async showTooltip(event: MouseEvent, targetEl: HTMLElement, cardName: string, setCode?: string) {
        this.hideTooltip(); 

        this.tooltipEl = document.body.createDiv({ cls: 'mtg-card-tooltip' });
        this.tooltipEl.setText('Ładowanie grafiki...');
        
        this.positionTooltip(event);

        const imageUrl = await this.getCardImageUrl(cardName, setCode);

        if (imageUrl && this.tooltipEl) {
            this.tooltipEl.empty();
            const img = this.tooltipEl.createEl('img');
            img.src = imageUrl;
            img.style.maxWidth = '350px';
            img.style.display = 'block';
        } else if (this.tooltipEl) {
            this.tooltipEl.setText('Nie znaleziono karty.');
        }
    }

    positionTooltip(event: MouseEvent) {
        if (!this.tooltipEl) return;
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