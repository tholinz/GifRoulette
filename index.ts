/*
* Vencord, a Discord client mod
* Copyright (c) 2025 tholin
* SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ApplicationCommandInputType, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { sendMessage } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { UserSettingsProtoStore } from "@webpack/common";

const settings = definePluginSettings({
    excludedGifs: {
        description: "Gifs to exclude from the selection pool (separated by commas or spaces)",
        type: OptionType.STRING,
        multiline: true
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

                // Remove excluded gifs
                const excl = new Set(settings.store.excludedGifs?.split(/[,\s]+/).filter(Boolean) || []);
                const urls = Object.keys(favoriteGifs).filter(e => !excl.has(e));

                const gif = urls[Math.floor(urls.length * Math.random())];
                sendMessage(ctx.channel.id, {
                    content: gif,
                });
            }
        }
    ]
});
