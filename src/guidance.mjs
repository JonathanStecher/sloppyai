import path from 'node:path';
import { DEFAULT_VIEWPORTS, SEVERITIES, SKILL_ROOT } from './assets.mjs';

const referenceFor = {
  accessibility: 'accessibility.md',
  ux: 'ux.md',
  copy: 'copy.md',
  performance: 'performance.md',
  security: 'security.md',
  engineering: 'engineering.md',
  design: 'design.md',
  media: 'media.md',
  rights: 'media.md',
  devex: 'engineering.md'
};

const visualQualityRuleIds = ['D24', 'D25', 'D26', 'D27', 'D28', 'D29', 'D30', 'D31'];

function referenceTranslation(brief, guideFile) {
  const style = brief?.referenceUse === 'style';
  return {
    mode: style ? 'style_adaptation' : 'quality_benchmark',
    primaryReference: brief?.references?.[0] ?? null,
    guideFile,
    instruction: style
      ? 'Reconstruct one primary reference system before adapting it: study actual desktop and phone views, record its visual relationships, and render a specimen with this product\'s content. Apply the requested design relationships while keeping the product\'s own logo, facts, assets and useful behavior.'
      : 'Study execution relationships without importing the reference\'s visual system. Choose this product\'s direction from its audience, task and accepted identity; quality-only research does not call for a style reconstruction.',
    studyFields: ['dated_source_and_coverage', 'reading_order', 'typography_metrics', 'geometry_and_corners', 'colour_and_imagery', 'controls_and_states', 'mobile_translation', 'transfer_map'],
    comparisonViews: ['desktop_top', 'phone_top', 'desktop_lower', 'phone_lower', 'affected_states'],
    outcomes: ['reference_access', 'specification', 'adaptation', 'rendered_comparison', 'useful_behavior', 'user_acceptance'].map(step => ({ step, status: 'not_assessed', evidence: [] })),
    status: 'not_assessed', evidence: [],
    assurance: 'A planning scaffold, not a loaded reference, completed study, automatic visual finding or user approval. No network requests or source changes are made by creating this guidance.'
  };
}

function designChangeContract(brief = {}) {
  const scope = brief.changeScope ?? 'refine';
  const instructions = {
    refine: 'Make focused repairs within the preferred direction and page purpose. Preserve the composition, imagery and colour relationships that the user values while addressing the requested changes. Simpler type or controls do not require replacing a landing page with a neutral catalogue.',
    redesign: 'Reconsider the composition and visual system within the requested redesign scope. Preserve product facts, useful behavior and explicitly protected choices; do not force the previous layout or a generic clean template onto the new direction.',
    restore: 'Restore the specified preferred version or direction before proposing further visual changes. Keep useful behavior and unrelated user work. Comparative preference does not approve every earlier detail; verify an exact restoration with source bytes when exact restoration was requested.'
  };
  return {
    scope, explicit: brief.changeScope !== undefined,
    preferredDirection: brief.preferredDirection ?? null,
    requestedChanges: brief.requestedChanges ?? [],
    preserve: brief.preserve ?? [], avoid: brief.avoid ?? [],
    instruction: instructions[scope],
    verification: [
      'Compare the preferred baseline and current result at matched desktop and phone widths, including a useful lower section and affected states. Name the source revisions and distinguish screenshots from source observations.',
      'Check the requested repair and the preserved page purpose, composition, imagery, colours and useful behavior separately. Fewer labels, smaller type or passing commands alone do not establish a visual improvement.',
      'Record unchanged or regressed visual execution even when functional checks pass. Keep missing rendered evidence and user acceptance unassessed; stop on an evidence-supported regression rather than continuing to simplify.'
    ],
    status: 'not_assessed', evidence: [],
    assurance: 'Planning guidance, not automatic scope enforcement or a taste verdict. The refine default does not override the user\'s requested redesign or restoration. A direction label does not load or verify a baseline.'
  };
}

function acceptedExecutionTransfer(guideFile) {
  return {
    guideFile,
    instruction: 'Transfer an accepted relationship only when this product has a local reason for it. Connect the product decision to its own visible evidence, related choices and useful action, then recheck the actual delivery view and affected states. Keep an accepted plain interface, conventional comparison or expressive identity when it fits; neither a map nor an initial-view action is required for every product.',
    acceptedExamples: [
      { id: 'short-stay', acceptedOn: '2026-11-28', acceptanceScope: 'overall_direction' },
      { id: 'wayline', acceptedOn: '2026-11-28', acceptanceScope: 'overall_direction' }
    ],
    studyFields: ['source_relationship', 'local_product_reason', 'product_owned_evidence', 'decision_group', 'initial_view_and_reflow', 'state_continuity', 'leave_with_example'],
    outcomes: ['local_fit', 'rendered_comparison', 'functional_preservation', 'new_product_acceptance'].map(step => ({ step, status: 'not_assessed', evidence: [] })),
    status: 'not_assessed', evidence: [],
    assurance: 'Historical acceptance applies to the named example direction only. This scaffold does not approve a new artifact, require a visual template, inspect pixels, change source or alter scores. Current rendered evidence and the new product\'s acceptance remain separate.'
  };
}

function productComposition(brief, guideFile, visual) {
  return {
    guideFile,
    requestedChanges: brief?.requestedChanges ?? [],
    instruction: 'When a product introduction still feels generic, connect the product facts to content roles and reading order before styling another hero. Compare a different composition when the arrangement itself was rejected. Use the substitute-content check as a question, not an authorship detector; preserve an accepted plain or direct-to-tool experience.',
    studyFields: ['product_anchor', 'content_roles', 'reading_order', 'image_roles', 'type_and_control_relationships', 'substitute_content_check', 'mobile_recomposition', 'state_continuity', 'delivery_context'],
    deliveryViewports: structuredClone(visual?.viewports ?? DEFAULT_VIEWPORTS),
    comparisonViews: ['desktop_top', 'phone_top', 'meaningful_lower_transition', 'affected_states'],
    outcomes: ['product_fit', 'composition', 'identity_continuity', 'useful_behavior', 'user_acceptance'].map(step => ({ step, status: 'not_assessed', evidence: [] })),
    status: 'not_assessed', evidence: [],
    assurance: 'An unassessed host review scaffold, not a generated composition, loaded reference, automated genericness finding or user approval. New imagery, unusual layouts and extra sections are optional, not requirements.'
  };
}

export function improvementGuidance(result) {
  const { report, config, catalog, patches, confirmedReviewFindings } = result;
  const reference = filename => path.join(SKILL_ROOT, 'references', filename);
  const builtInFindings = new Set(patches.map(patch => patch.findingId));
  const findings = report.findings.filter(item => item.disposition === 'open').sort((a, b) =>
    SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) ||
    Number(b.confidence === 'supported') - Number(a.confidence === 'supported'));
  const steps = findings.map(finding => ({
    findingId: finding.id,
    ruleId: finding.ruleId,
    method: builtInFindings.has(finding.id) ? 'built_in' : 'contextual',
    reviewerConfirmed: confirmedReviewFindings.has(finding.id),
    verification: catalog.byId.get(finding.ruleId)?.verification || []
  }));
  return {
    checklistFile: reference('release-review.md'),
    checklistTemplateFile: path.join(SKILL_ROOT, 'checklists', 'release.json'),
    repairGuideFile: reference('repairs.md'),
    rubricFile: reference('ratings.md'),
    reviewSchemaFile: path.join(SKILL_ROOT, 'schemas', 'review.schema.json'),
    domains: config.domains,
    domainReferences: Object.fromEntries(config.domains.map(domain => [domain, reference(referenceFor[domain])])),
    ...(config.domains.includes('design') ? {
      designReview: {
        guideFile: reference('visual-quality.md'),
        brief: config.designBrief ?? {},
        changeContract: designChangeContract(config.designBrief),
        referenceTranslation: referenceTranslation(config.designBrief, reference('reference-reconstruction.md')),
        productComposition: productComposition(config.designBrief, reference('product-composition.md'), config.visual),
        acceptedExecutionTransfer: acceptedExecutionTransfer(reference('accepted-refinement.md')),
        referencePolicy: {
          use: config.designBrief?.referenceUse ?? 'quality',
          explicit: config.designBrief?.referenceUse !== undefined,
          references: config.designBrief?.references ?? [],
          instruction: config.designBrief?.referenceUse === 'style'
            ? 'Apply only the requested visual direction while preserving the product, content and useful behavior. A style reference is not permission to copy unrelated product flows or assets.'
            : 'Use references to assess execution quality. Derive the visual direction from this product; do not transfer a reference palette, font, layout or signature interaction merely to match its quality.'
        },
        qualityWorkflow: {
          guideFile: reference('quality-benchmarks.md'),
          decisionGuideFile: reference('design-decisions.md'),
          identityGuideFile: reference('product-identity.md'),
          identityResetGuideFile: reference('identity-reset.md'),
          landingPageGuideFile: reference('landing-pages.md'),
          acceptedExampleGuideFile: reference('accepted-refinement.md'),
          status: 'not_assessed',
          evidence: [],
          checks: [
            { id: 'reference_intent', question: 'What is the reference being used to assess, and what current evidence supports that comparison?' },
            { id: 'reference_reconstruction', question: 'For an explicit style adaptation, which primary system was inspected at desktop and phone widths, what measured or observed specification was reconstructed with this product\'s actual content, and what matched rendered comparison supports the transfer? For quality-only research, which execution criteria transfer without importing the visual skin? Keep research, implementation, behavior and acceptance outcomes separate.' },
            { id: 'product_direction', question: 'Which visual decisions follow from this audience, task, content and accepted identity?' },
            { id: 'surface_purpose_and_story', question: 'Is this an operating screen, a product landing page or a mixture? For a landing page, how do the offer, focal visual, reading progression and useful demonstration help a new visitor understand and choose the actual product, without inventing proof or replacing an accepted direct-to-tool experience?' },
            { id: 'demonstration_fit', question: 'What primary benefit does the page promise, and does the main example visibly demonstrate that benefit? For a website-design improvement, compare actual rendered versions with honest attribution; a correct source-code repair alone does not show visual improvement. Keep source, terminal, text or security examples when those outcomes fit the actual pitch. Do not invent a standalone product interface or infer user acceptance from a working example.' },
            { id: 'identity_acceptance', question: 'Which identity choices did the user accept, which were generated defaults, and which were rejected? If an earlier direction is preferred, what should be restored, and which requested type, control or copy refinements can be made within it without replacing the page purpose or composition?' },
            { id: 'decoration_purpose', question: 'Which overlines, subtitles, FAQ blocks, section numbers, separators, type emphasis and icons supply needed information, and which were generated defaults or rejected choices? Are real labels, controls, focus and state information preserved?' },
            { id: 'different_assumption', question: 'If the look was rejected, which materially different approach was compared with the same content and required behavior?' },
            { id: 'reference_relationships', question: 'Which relationships were observed in actual product websites, what principle transfers, and what identity or assets must remain with those references?' },
            { id: 'positive_identity', question: 'What positive identity follows from this product, and how do content, type, colour, imagery and interaction reinforce it beyond the removal of generic decoration?' },
            { id: 'accepted_execution_transfer', question: 'When learning from an accepted example, what local product decision supports the transfer? Identify its own visible evidence, related choices and useful action, then compare the actual delivery view, phone reflow and affected states. Keep the source palette, imagery, type and composition with its example unless explicitly requested; prior acceptance does not approve this result.' },
            { id: 'composition_baseline', question: 'When the layout was rejected, what reading order, content priority, image role and repeated spatial relationships caused that response?' },
            { id: 'alternative_independence', question: 'Do matched desktop and phone renders, including a grayscale comparison and useful lower section, show a different reading experience rather than two treatments of the rejected model?' },
            { id: 'type_and_control_language', question: 'How do real product names, prices, form labels, errors and normal/focus/selected controls express the chosen identity, and what rendered specimens support those decisions?' },
            { id: 'proportion_and_familiarity', question: 'If the different redesign still feels awkward, which choices were overcorrected? Do brand, headline, imagery and controls have credible proportions for this service, and what actual comparison or user preference supports the calibration without overriding accepted expressive choices?' },
            { id: 'rejected_bundle_recheck', question: 'Which rejected relationships changed and which stayed for a useful reason? If the combined treatment remains, is the visual repair recorded as unchanged or failed separately from passing functional checks?' },
            { id: 'identity_continuity', question: 'What was created or strengthened across the whole page and useful states, and what current rendered evidence supports that judgment?' },
            { id: 'coherent_execution', question: 'How do type metrics, an imagery system, composition, surfaces and familiar controls form a product-specific visual system beyond the headline and hero image? What do current desktop and phone renders show about those relationships and the requested corner treatment in selection, costs and recovery?' },
            { id: 'product_specific_composition', question: 'Which product facts determine the content roles, reading order and image roles? If the arrangement was rejected, what different composition was compared? If another product could replace the words and image unchanged, which useful product-specific relationship is missing? Inspect the lower transition, phone recomposition and affected states; preserve accepted plain pages and do not require novelty or extra imagery.' },
            { id: 'delivery_context', question: 'At the actual delivery width, zoom and surrounding context, does the selected reference relationship survive? Capture the real browser panel or configure visual.viewports when known. Compare the same view instead of inferring acceptance from a wider showcase screenshot, a default desktop/phone pair or a passing layout command.' },
            { id: 'rendered_critique', question: 'Which specific rendered weaknesses were improved at page and detail scale, and which remain?' },
            { id: 'preserved_behavior', question: 'Do meaningful content, controls, responsive states and recovery paths still work?' }
          ]
        },
        assurance: 'Contextual visual review requires current rendered evidence; source checks do not assess taste.',
        criteria: visualQualityRuleIds.map(ruleId => catalog.byId.get(ruleId)).filter(Boolean).map(rule => ({
          ruleId: rule.id, title: rule.title, guidance: rule.guidance,
          verification: rule.verification, status: 'not_assessed', evidence: [], score: null
        }))
      }
    } : {}),
    steps
  };
}
