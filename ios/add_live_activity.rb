#!/usr/bin/env ruby
# Adds the FocusLiveActivity Widget Extension target + wires the main-app
# LiveActivityManager bridge files into BrainRot.
#
# Idempotent: re-running is safe — it skips a target that already exists
# and skips file refs that are already present.

require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project      = Xcodeproj::Project.open(project_path)

main_target = project.targets.find { |t| t.name == 'BrainRot' }
abort "❌ BrainRot target not found" unless main_target

dev_team        = '2N6RK7LVDC'
widget_name     = 'FocusLiveActivity'
widget_bundle   = 'com.safee.TouchGrass.FocusLiveActivity'
source_dir      = widget_name # ios/FocusLiveActivity/
deploy_target   = '16.2'
app_group       = 'group.com.safee.TouchGrass'

# ─── 1. Wire LiveActivityManager.swift / .m into the BrainRot target ────────
puts "🔧 Wiring LiveActivityManager into BrainRot target..."

brainrot_group = project.main_group['BrainRot']
abort "❌ BrainRot group not found" unless brainrot_group

%w[LiveActivityManager.swift LiveActivityManager.m].each do |fname|
  full_path = File.join(__dir__, 'BrainRot', fname)
  unless File.exist?(full_path)
    puts "  ⚠️  #{fname} not on disk, skipping"
    next
  end

  # Skip if already referenced in the project — we match by basename to
  # avoid creating a second file ref every time the script runs.
  existing = brainrot_group.files.find { |f| f.path == fname }
  if existing
    in_sources = main_target.source_build_phase.files.any? { |bf| bf.file_ref == existing }
    unless in_sources
      main_target.source_build_phase.add_file_reference(existing)
      puts "  ✅ #{fname} added to BrainRot Compile Sources (was orphaned)"
    else
      puts "  ✓  #{fname} already in BrainRot Compile Sources"
    end
    next
  end

  # The BrainRot group has path="" so file paths in it need to be
  # prefixed with the actual subdir name to resolve correctly. Existing
  # files in the group follow this convention (BrainRot/AppDelegate.swift,
  # etc.) so we mirror it.
  file_ref = brainrot_group.new_file("BrainRot/#{fname}")
  main_target.source_build_phase.add_file_reference(file_ref)
  puts "  ✅ #{fname} added"
end

# ─── 2. Create the Widget Extension target ──────────────────────────────────
puts ""
puts "📦 Adding FocusLiveActivity Widget Extension target..."

existing = project.targets.find { |t| t.name == widget_name }
if existing
  puts "  ℹ️  Target '#{widget_name}' already exists — refreshing build settings only."
  existing.build_configurations.each do |config|
    config.build_settings['PRODUCT_NAME']    = widget_name
    config.build_settings['EXECUTABLE_NAME'] = widget_name
  end
  project.save
  puts "  ✅ PRODUCT_NAME set on existing target."
  exit 0
end

target = project.new_target(:app_extension, widget_name, :ios, deploy_target)

# A Widget Extension is just an app extension whose Info.plist has the
# `com.apple.widgetkit-extension` extension point — there's no separate
# xcodeproj product type. The product file extension is .appex.

target.build_configurations.each do |config|
  bs = config.build_settings
  # PRODUCT_NAME / EXECUTABLE_NAME are CRITICAL — without them, Xcode
  # produces a `.appex` with an empty name, which collides with itself
  # ("Multiple commands produce ...") because both the create-directory
  # and lipo phases land on the same path.
  bs['PRODUCT_NAME']               = widget_name
  bs['EXECUTABLE_NAME']            = widget_name
  bs['PRODUCT_BUNDLE_IDENTIFIER']  = widget_bundle
  bs['DEVELOPMENT_TEAM']           = dev_team
  bs['SWIFT_VERSION']              = '5.0'
  bs['IPHONEOS_DEPLOYMENT_TARGET'] = deploy_target
  bs['TARGETED_DEVICE_FAMILY']     = '1,2'
  bs['CODE_SIGN_STYLE']            = 'Automatic'
  bs['INFOPLIST_FILE']             = "#{source_dir}/Info.plist"
  bs['GENERATE_INFOPLIST_FILE']    = 'NO'
  bs['CURRENT_PROJECT_VERSION']    = '1'
  bs['MARKETING_VERSION']          = '1.0'
  bs['SKIP_INSTALL']               = 'YES'
  bs['CODE_SIGN_ENTITLEMENTS']     = "#{source_dir}/#{widget_name}.entitlements"
  # Required so the bundle is treated as a WidgetKit extension at install time.
  bs['LD_RUNPATH_SEARCH_PATHS']    = '$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks'
  bs['ENABLE_USER_SCRIPT_SANDBOXING'] = 'NO'
end

# Add Swift sources
group = project.new_group(widget_name, source_dir)
Dir.glob(File.join(__dir__, source_dir, '*.swift')).sort.each do |file|
  fname = File.basename(file)
  file_ref = group.new_file(fname)
  target.source_build_phase.add_file_reference(file_ref)
  puts "  ✅ Added source: #{fname}"
end

# Reference Info.plist + entitlements in the project navigator (not compiled)
%w[Info.plist].each do |fname|
  if File.exist?(File.join(__dir__, source_dir, fname))
    group.new_file(fname)
  end
end
ent_path = File.join(__dir__, source_dir, "#{widget_name}.entitlements")
if File.exist?(ent_path)
  group.new_file("#{widget_name}.entitlements")
end

# Link frameworks. ActivityKit + WidgetKit + SwiftUI are all we need —
# everything else is in the SDK by default.
%w[WidgetKit SwiftUI ActivityKit].each do |fw|
  ref = project.frameworks_group.new_file(
    "System/Library/Frameworks/#{fw}.framework",
    :sdk_root,
  )
  target.frameworks_build_phase.add_file_reference(ref)
end

# Embed the .appex into the main app bundle
embed_phase = main_target.build_phases.find do |p|
  p.is_a?(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase) &&
    p.name == 'Embed App Extensions'
end
unless embed_phase
  embed_phase = project.new(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase)
  embed_phase.name = 'Embed App Extensions'
  embed_phase.symbol_dst_subfolder_spec = :plug_ins
  main_target.build_phases << embed_phase
end

build_file = embed_phase.add_file_reference(target.product_reference)
build_file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

main_target.add_dependency(target)

project.save

puts ""
puts "✅ Saved. Targets in project:"
project.targets.each { |t| puts "  - #{t.name} (#{t.product_type})" }
puts ""
puts "Next: build BrainRot scheme (Cmd-B in Xcode, or `xcodebuild` from CLI)."
