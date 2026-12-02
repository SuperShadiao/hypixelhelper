const openGroupIdToRealGroupId = {
    "45603F42798899B9BA95CD9E53D1E106": "728972740"
}

export async function onRequest(context) {
    const url = new URL(context.request.url);

    let qqgroup = url.searchParams.get("g");
    let file = url.searchParams.get("file");
    
    if(openGroupIdToRealGroupId[qqgroup]) {
        return Response.redirect(new URL("/qgr?g=" + openGroupIdToRealGroupId[qqgroup] + (file ? "&file=" + file : ""), url));
    }

    if(!file) {
        return context.next();
    }

    let filePath = "https://xiaoshadiao.club/sitesources/mds/qgr/" + qqgroup + "/" + file;

    let response = await context.env.ASSETS.fetch(filePath);
    let buffer = await response.arrayBuffer();
    if(String.fromCharCode.apply(null, new Uint8Array(buffer, 0, 2)).startsWith("<!")) {
        return context.env.ASSETS.fetch("https://xiaoshadiao.club/sitesources/mds/404.md");
    } else {
        return new Response(buffer, {
            headers: response.headers
        });
    }
}