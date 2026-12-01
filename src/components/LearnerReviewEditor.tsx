"use client";
import { useId } from "react";
import { MAX_REVIEWS, type LearnerReview } from "../lib/yotion-customer-facts";
import "./learner-review-editor.css";

type Props = {
  value: LearnerReview[];
  onChange: (value: LearnerReview[]) => void;
  permission: boolean;
  onPermissionChange: (value: boolean) => void;
  disabled?: boolean;
  readOnly?: boolean;
};
const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
export function LearnerReviewEditor({value,onChange,permission,onPermissionChange,disabled=false,readOnly=false}: Props) {
  const id=useId();
  const now=new Date();
  const year=now.getFullYear();
  const update=(i:number,patch:Partial<LearnerReview>)=>onChange(value.map((r,j)=>j===i?{...r,...patch}:r));
  return <fieldset className="lre" disabled={disabled||readOnly}>
    <legend><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M21 11a8 8 0 0 1-8 8H8l-5 3V11a9 9 0 0 1 18 0Z"/><path d="M8 10h8m-8 4h5"/></svg> Learner reviews</legend>
    <p>Add up to three reviews from previous learners. We’ll take care of how they appear on your website.</p>
    <p className="lre-count" aria-live="polite">{value.length} of {MAX_REVIEWS} reviews added</p>
    {value.map((r,i)=><section className="lre-card" key={i} aria-labelledby={id+"-heading-"+i}>
      <div className="lre-header"><h3 id={id+"-heading-"+i}>Review {i+1}</h3><button type="button" className="lre-remove" aria-label={"Remove review "+(i+1)} onClick={()=>onChange(value.filter((_,j)=>j!==i))}>Remove</button></div>
      <label htmlFor={id+"-name-"+i}>Reviewer’s name *</label>
      <input id={id+"-name-"+i} value={r.reviewerName} maxLength={140} required placeholder="e.g. Sophie M." onChange={e=>update(i,{reviewerName:e.target.value})}/>
      <div className="lre-date">
        <div><label htmlFor={id+"-month-"+i}>Pass month *</label><select id={id+"-month-"+i} required value={r.passedMonth||""} onChange={e=>update(i,{passedMonth:Number(e.target.value)})}><option value="">Month</option>{months.map((m,j)=><option key={m} value={j+1} disabled={r.passedYear===year&&j>now.getMonth()}>{m}</option>)}</select></div>
        <div><label htmlFor={id+"-year-"+i}>Pass year *</label><select id={id+"-year-"+i} required value={r.passedYear||""} onChange={e=>{const y=Number(e.target.value);update(i,{passedYear:y,...(y===year&&r.passedMonth>now.getMonth()+1?{passedMonth:0}:{})})}}><option value="">Year</option>{Array.from({length:year-1899},(_,j)=><option key={year-j} value={year-j}>{year-j}</option>)}</select></div>
      </div>
      <label htmlFor={id+"-text-"+i}>Original review *</label>
      <textarea id={id+"-text-"+i} rows={4} required maxLength={1500} value={r.text} onChange={e=>update(i,{text:e.target.value})} placeholder="Paste the learner’s original review here. For example: I was nervous when I started, but my instructor helped me build my confidence at my own pace."/>
      <small>Please use the learner’s original words.</small>
    </section>)}
    <button type="button" className="lre-add" disabled={value.length>=MAX_REVIEWS} onClick={()=>onChange([...value,{reviewerName:"",passedMonth:0,passedYear:0,text:""}])}>{value.length>=MAX_REVIEWS?"Maximum of 3 reviews reached":"+ Add a review"}</button>
    {value.length>0?<label className="lre-permission"><input type="checkbox" checked={permission} required onChange={e=>onPermissionChange(e.target.checked)}/> I have permission to feature these reviews on my website.</label>:<p>No reviews yet? You can skip this section and provide them later.</p>}
  </fieldset>;
}
