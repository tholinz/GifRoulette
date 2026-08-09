/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { Card } from "@components/Card";
import { Flex } from "@components/Flex";
import { HeadingSecondary } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { sendMessage } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import * as t from "@vencord/discord-types";
import { filters } from "@webpack";
import { UserSettingsProtoStore, useState } from "@webpack/common";
import { waitForComponent } from "@webpack/common/internal";
import { CSSProperties } from "react";

const Paginator = waitForComponent<t.Paginator>("Paginator", filters.componentByCode('rel:"prev",children:'));

const settings = definePluginSettings({
    excludedGifs: {
        type: OptionType.COMPONENT,
        component: GifSelectorComponent
    },
    whitelistMode: {
        type: OptionType.BOOLEAN,
        description: "Enable whitelist mode (Choose only from selected gifs)"
    }
});

export default definePlugin({
    name: "GifRoulette",
    description: "Send a random gif from your favorites with the /gifroulette command.",
    authors: [{ name: "tholin", id: 1146526680773578784n }],
    settings,
    commands: [
        {
            inputType: ApplicationCommandInputType.BUILT_IN,
            name: "gifroulette",
            description: "Sends a random gif from your favorites.",
            execute: async (_, ctx) => {
                const frecency = UserSettingsProtoStore.frecencyWithoutFetchingLatest;
                const favoriteGifs = frecency?.favoriteGifs?.gifs;

                if (!favoriteGifs || Object.keys(favoriteGifs).length === 0) {
                    return sendBotMessage(ctx.channel.id, {
                        content: "You don't have any favorite gifs!",
                    });
                }

                const urls = Object.keys(favoriteGifs);

                // Remove (or only include) selected gifs
                const excl = new Set(settings.store.excludedGifs);
                const filtered = settings.store.whitelistMode
                    ? urls.filter(u => excl.has(u))
                    : urls.filter(u => !excl.has(u));

                if (!filtered || filtered.length === 0) {
                    return sendBotMessage(ctx.channel.id, {
                        content: `All your favorite gifs are blocked by the current ${settings.store.whitelistMode ? "whitelist" : "blacklist"}! Review your configuration and try again.`
                    });
                }

                const gif = filtered[Math.floor(filtered.length * Math.random())];
                sendMessage(ctx.channel.id, {
                    content: gif,
                });
            }
        }
    ]
});

// Gif interface for type matching
interface Gif {
    format: number;
    order: number;
    src: string;
    // there's other attributes but idc about them
}

// All this for a single setting award
function GifSelectorComponent() {
    const [selected, setSelected] = useState(settings.store.excludedGifs || []);
    const [page, setPage] = useState(1);

    const pageSize = 15;

    const handleSelect = (url: string) => {
        const newSelected = selected.includes(url)
            ? selected.filter((u: string) => u !== url)
            : [...selected, url];

        setSelected(newSelected);
        settings.store.excludedGifs = newSelected;
    };

    const frecency = UserSettingsProtoStore.frecencyWithoutFetchingLatest;
    const favoriteGifs = frecency?.favoriteGifs?.gifs;

    const entries = Object.entries(favoriteGifs || {}) as [string, Gif][];
    entries.sort((a, b) => b[1].order - a[1].order); // Sorting in added order, descending

    const visible = entries.slice((page - 1) * pageSize, page * pageSize);

    return (
        <section>
            <HeadingSecondary>Excluded Gifs</HeadingSecondary>
            <Paragraph className={Margins.bottom8}>Select gifs to exclude from the pool</Paragraph>
            {entries.length !== 0 ? (
                <>
                    <Flex flexWrap="wrap" gap={"8px"}>
                        {visible.map(([url, gif]) => (
                            <GifPreview
                                key={url}
                                url={url}
                                gif={gif}
                                selected={selected.includes(url)}
                                onSelect={handleSelect}
                            />
                        ))}
                    </Flex>

                    <div style={{ whiteSpace: "nowrap", justifyContent: "center", display: "flex" }}>
                        <Paginator
                            currentPage={page}
                            maxVisiblePages={10}
                            pageSize={pageSize}
                            totalCount={entries.length}
                            onPageChange={setPage}
                        />
                    </div>
                </>
            ) : (
                <Card style={{ textAlign: "center" }}>
                    <Paragraph>You don't have any favorite gifs!</Paragraph>
                </Card>
            )}
        </section >
    );
}

function GifPreview({ url, gif, selected, onSelect }) {
    // A format of 2 means the gif is an embedded video
    const isVideo = gif.format === 2;
    const wlMode = settings.store.whitelistMode;

    const containerStyle: CSSProperties = {
        width: "100px",
        height: "100px",
        position: "relative",
        backgroundColor: "#2b2d31",
        borderRadius: "4px",
        border: selected
            ? `2px solid ${wlMode
                ? "var(--brand-500)"
                : "var(--red-360)"}`
            : "2px solid transparent",
        cursor: "pointer",
    };

    const mediaStyle: CSSProperties = {
        maxWidth: "96px",
        maxHeight: "96px",
    };

    const overlayStyle: CSSProperties = {
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: wlMode
            ? "var(--brand-500)"
            : "var(--red-360)",
        pointerEvents: "none",
        opacity: 0.4,
        display: selected ? "block" : "none"
    };

    return (
        <Flex
            justifyContent="center"
            alignItems="center"
            style={containerStyle}
            onClick={() => onSelect(url)}
        >
            {isVideo ? (
                <video
                    src={gif.src}
                    autoPlay
                    loop
                    muted
                    style={mediaStyle}
                />
            ) : (
                <img
                    src={gif.src}
                    style={mediaStyle}
                />
            )}
            <div style={overlayStyle} />
        </Flex>
    );
}
