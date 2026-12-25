import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "ShikshaPay",
        short_name: "ShikshaPay",
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#0b4ea2",
        icons: [
            {
                src: "/icon.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
        ],
    };
}