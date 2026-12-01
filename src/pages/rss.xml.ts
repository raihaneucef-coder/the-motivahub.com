import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { imageMimeType } from '../utils/image';

export async function GET(context: APIContext) {
  // Same indexable rule as the journal listings: a noindex post is a retired
  // route, so the feed must not keep handing subscribers links to it.
  const posts = (await getCollection('blog'))
    .filter((p) => !p.data.draft && !p.data.noindex)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
    .slice(0, 50);

  return rss({
    title: 'Motiva Hub — Journal',
    description: 'Motivation, growth, and better habits, delivered daily — essays on mindset, discipline, and the long ascent.',
    site: context.site!,
    // RSS 2.0 allows a single <language> per channel.
    customData: `<language>en-us</language><atom:link href="${context.site}rss.xml" rel="self" type="application/rss+xml" xmlns:atom="http://www.w3.org/2005/Atom"/>`,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    items: posts.map((post) => {
      const imgUrl = post.data.image.startsWith('http') ? post.data.image : new URL(post.data.image, context.site!).href;
      const mime = imageMimeType(post.data.image);
      const categories = [post.data.topic, post.data.readTime].filter(Boolean);
      // Raw CDATA — never percent-encode, or readers show markup as text.
      const content = `<![CDATA[<img src="${imgUrl}" alt="${post.data.title.replace(/"/g, '&quot;')}" /><p>${post.data.description}</p>]]>`;
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        link: `/journal/${post.id}/`,
        author: `newsletter@the-motivahub.com (Youssef Raihane)`,
        categories,
        customData: `<dc:creator xmlns:dc="http://purl.org/dc/elements/1.1/">Youssef Raihane</dc:creator><enclosure url="${imgUrl}" type="${mime}"/><content:encoded xmlns:content="http://purl.org/rss/1.0/modules/content/">${content}</content:encoded>`,
      };
    }),
  });
}
