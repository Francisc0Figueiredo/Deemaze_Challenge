import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";

export default async function onShare() {
    try {
        if (!(await Sharing.isAvailableAsync())) {
            throw new Error("Sharing não está disponível neste dispositivo.");
        }
        const asset = Asset.fromModule(require("../assets/images/teste.jpg"));
        await asset.downloadAsync();

        const uri = asset.localUri ?? asset.uri;

        await Sharing.shareAsync(uri, { mimeType: "image/jpeg" });
        console.log("enviado com sucesso!");
    } catch (error) {
        console.error("Erro ao compartilhar:", error);
    }
}
