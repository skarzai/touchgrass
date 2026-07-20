#!/usr/bin/env ruby
require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project = Xcodeproj::Project.open(project_path)

main_target = project.targets.find { |t| t.name == 'BrainRot' }
monitor_target = project.targets.find { |t| t.name == 'DeviceActivityMonitorExtension' }
report_target = project.targets.find { |t| t.name == 'DeviceActivityReportExtension' }

abort "ERROR: Main target not found" unless main_target
abort "ERROR: Monitor extension target not found" unless monitor_target
abort "ERROR: Report extension target not found" unless report_target

puts "Found all 3 targets"

# ── 1. Force correct bundle IDs (unconditional, all configs) ──────────────────

bundle_ids = {
  'BrainRot' => 'com.safee.TouchGrass',
  'DeviceActivityMonitorExtension' => 'com.safee.TouchGrass.DeviceActivityMonitor',
  'DeviceActivityReportExtension' => 'com.safee.TouchGrass.DeviceActivityReport',
}

project.targets.each do |target|
  next unless bundle_ids.key?(target.name)
  bid = bundle_ids[target.name]
  target.build_configurations.each do |config|
    # Remove any SDK-conditional overrides
    config.build_settings.delete_if { |k, _| k.start_with?('PRODUCT_BUNDLE_IDENTIFIER[') }
    config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = bid
  end
  puts "  #{target.name} => #{bid}"
end

# ── 2. Ensure extension targets have correct build settings ───────────────────

[monitor_target, report_target].each do |ext|
  ext.build_configurations.each do |config|
    config.build_settings['SKIP_INSTALL'] = 'YES'
    config.build_settings['CODE_SIGN_STYLE'] = 'Automatic'
    config.build_settings['DEVELOPMENT_TEAM'] = '2N6RK7LVDC'
    config.build_settings['SWIFT_VERSION'] = '5.0'
    config.build_settings['PRODUCT_NAME'] = ext.name
    config.build_settings['GENERATE_INFOPLIST_FILE'] = 'NO'
    config.build_settings['CLANG_ENABLE_MODULES'] = 'YES'
    config.build_settings['SWIFT_EMIT_LOC_STRINGS'] = 'YES'
  end
  puts "  Fixed build settings for #{ext.name}"
end

# Set deployment targets
monitor_target.build_configurations.each { |c| c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '16.0' }
report_target.build_configurations.each { |c| c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '16.0' }

# ── 3. Remove any existing embed phase (clean slate) ──────────────────────────

main_target.build_phases.each do |phase|
  if phase.is_a?(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase) && phase.name == 'Embed App Extensions'
    main_target.build_phases.delete(phase)
    puts "  Removed old 'Embed App Extensions' phase"
  end
end

# Also remove any existing dependencies on extension targets
main_target.dependencies.each do |dep|
  if dep.target && ['DeviceActivityMonitorExtension', 'DeviceActivityReportExtension'].include?(dep.target.name)
    main_target.dependencies.delete(dep)
    puts "  Removed old dependency on #{dep.target.name}"
  end
end

# ── 4. Create fresh Embed App Extensions build phase ──────────────────────────

embed_phase = project.new(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase)
embed_phase.name = 'Embed App Extensions'
embed_phase.symbol_dst_subfolder_spec = :plug_ins  # 13 = PlugIns folder (.appex destination)
embed_phase.dst_path = ''

# Add extension products to the embed phase
[monitor_target, report_target].each do |ext|
  product_ref = ext.product_reference
  if product_ref
    build_file = embed_phase.add_file_reference(product_ref, true)
    # Set "Code Sign On Copy" attribute
    build_file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
    puts "  Added #{ext.name}.appex to embed phase"
  else
    puts "  WARNING: No product reference for #{ext.name}"
  end
end

main_target.build_phases << embed_phase
puts "  Created 'Embed App Extensions' build phase"

# ── 5. Add target dependencies ────────────────────────────────────────────────

[monitor_target, report_target].each do |ext|
  main_target.add_dependency(ext)
  puts "  Added dependency: BrainRot -> #{ext.name}"
end

# ── 6. Save ──────────────────────────────────────────────────────────────────

project.save
puts "\nDone! Extensions are now embedded in the main app."
