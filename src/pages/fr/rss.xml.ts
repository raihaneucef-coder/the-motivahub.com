import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { getFrenchSlug } from '../../utils/i18n';
import { imageMimeType } from '../../utils/image';

export async function GET(context: APIContext) {
  const posts = (await getCollection('blog'))
    .filter((p) => !p.data.draft && !p.data.noindex)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
    .slice(0, 50);

  return rss({
    title: 'Motiva Hub — Le Journal (FR)',
    description: 'Motivation, croissance et meilleures habitudes — essais en français sur l’état d’esprit, la discipline et la longue ascension.',
    site: context.site!,
    // FR feed lives under /fr/ so the default language matches the channel.
    customData: `<language>fr-fr</language><atom:link href="${context.site}fr/rss.xml" rel="self" type="application/rss+xml" xmlns:atom="http://www.w3.org/2005/Atom"/>`,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    items: posts.map((post) => {
      const imgUrl = post.data.image.startsWith('http') ? post.data.image : new URL(post.data.image, context.site!).href;
      const mime = imageMimeType(post.data.image);
      const title = post.data.titleFr || post.data.title;
      const description = post.data.descriptionFr || post.data.description;
      const categories = [post.data.topic, post.data.readTime].filter(Boolean);
      const content = `<![CDATA[<img src="${imgUrl}" alt="${title.replace(/"/g, '&quot;')}" /><p>${description}</p>]]>`;
      return {
        title,
        description,
        pubDate: post.data.pubDate,
        link: `/fr/journal/${getFrenchSlug(post.id)}/`,
        author: `newsletter@the-motivahub.com (Youssef Raihane)`,
        categories,
        customData: `<dc:creator xmlns:dc="http://purl.org/dc/elements/1.1/">Youssef Raihane</dc:creator><enclosure url="${imgUrl}" type="${mime}"/><content:encoded xmlns:content="http://purl.org/rss/1.0/modules/content/">${content}</content:encoded>`,
      };
    }),
  });
}
