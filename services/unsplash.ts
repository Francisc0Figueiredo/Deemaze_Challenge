import Constants from 'expo-constants';

const ACCESS_KEY: string | undefined = Constants.expoConfig?.extra?.unsplashAccessKey;

export async function getRandomAnimalImage(animal: string): Promise<string> {
    if (!ACCESS_KEY) throw new Error('Missing Unsplash access key');
    const url = `https://api.unsplash.com/photos/random?query=${encodeURIComponent(animal)}&content_filter=high&orientation=portrait&count=1`;
    const res = await fetch(url, {
        headers: { Authorization: `Client-ID ${ACCESS_KEY}` }
    });

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Unsplash error ${res.status}: ${text}`);
    }

    const data = await res.json();
    // API returns an array when count=1
    const item = Array.isArray(data) ? data[0] : data;
    const uri = item?.urls?.regular ?? item?.urls?.small;
    if (!uri) throw new Error('No image URL returned');
    return uri as string;
}
