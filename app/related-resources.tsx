import {ExternalLink} from 'lucide-react';

export const resources=[
 {title:'圖詞配對',href:'https://wordwall.net/teacher/16528342/folder/8937793/%E5%9C%96%E8%A9%9E%E9%85%8D%E5%B0%8D'},
 {title:'詞語尋寶趣',href:'https://ftw.se365edu.com/'},
 {title:'詞語理解練習',href:'https://sites.google.com/view/sentencematch/%E9%A6%96%E9%A0%81'},
 {title:'錯字搜查隊',href:'https://sites.google.com/view/correcttypo/'},
 {title:'找字高手',href:'https://findword.se365edu.com/classroom'},
];

export default function RelatedResources(){
 return <section className="related-resources" aria-label="相關練習資源">
  <h2>相關練習資源</h2>
  <ul className="related-resources-list">{resources.map(resource=><li key={resource.href}>
   <a href={resource.href} target="_blank" rel="noopener noreferrer">
    <span className="related-resource-name">{resource.title}<ExternalLink size={16} aria-hidden="true"/></span>
    <small>開啟新分頁</small>
   </a>
  </li>)}</ul>
 </section>;
}
