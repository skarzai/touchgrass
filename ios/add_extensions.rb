#!/usr/bin/env ruby
require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project = Xcodeproj::Project.open(project_path)

main_target = project.targets.find { |t| t.name == 'BrainRot' }
dev_team = '2N6RK7LVDC'

# ─── Helper: create an app extension target ─────────────────────────────────
def add_extension_target(project, main_target, name, bundle_id, dev_team, source_dir, frameworks)
  # Check if target already exists
  if project.targets.find { |t| t.name == name }
    puts "  ⚠️  Target '#{name}' already exists, skipping"
    return nil
  end

  # Create the target
  target = project.new_target(
    :app_extension,
    name,
    :ios,
    '16.0'
  )

  # Configure build settings for both Debug and Release
  target.build_configurations.each do |config|
    config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = bundle_id
    config.build_settings['DEVELOPMENT_TEAM'] = dev_team
    config.build_settings['SWIFT_VERSION'] = '5.0'
    config.build_settings['TARGETED_DEVICE_FAMILY'] = '1,2'
    config.build_settings['CODE_SIGN_STYLE'] = 'Automatic'
    config.build_settings['INFOPLIST_FILE'] = "#{source_dir}/Info.plist"
    config.build_settings['GENERATE_INFOPLIST_FILE'] = 'NO'
    config.build_settings['CURRENT_PROJECT_VERSION'] = '1'
    config.build_settings['MARKETING_VERSION'] = '1.0'
    config.build_settings['SKIP_INSTALL'] = 'YES'

    # App Groups entitlement
    config.build_settings['CODE_SIGN_ENTITLEMENTS'] = "#{source_dir}/#{name}.entitlements"
  end

  # Add source files to the target
  group = project.new_group(name, source_dir)
  Dir.glob(File.join(__dir__, source_dir, '*.swift')).each do |file|
    file_ref = group.new_file(File.basename(file))
    target.source_build_phase.add_file_reference(file_ref)
  end

  # Add Info.plist as a reference (not compiled)
  plist_path = File.join(__dir__, source_dir, 'Info.plist')
  if File.exist?(plist_path)
    group.new_file('Info.plist')
  end

  # Link required frameworks
  frameworks.each do |fw_name|
    framework_ref = project.frameworks_group.new_file("System/Library/Frameworks/#{fw_name}.framework", :sdk_root)
    target.frameworks_build_phase.add_file_reference(framework_ref)
  end

  # Embed extension in main app
  embed_phase = main_target.build_phases.find { |p| p.is_a?(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase) && p.name == 'Embed App Extensions' }
  unless embed_phase
    embed_phase = project.new(Xcodeproj::Project::Object::PBXCopyFilesBuildPhase)
    embed_phase.name = 'Embed App Extensions'
    embed_phase.symbol_dst_subfolder_spec = :plug_ins
    main_target.build_phases << embed_phase
  end

  product_ref = target.product_reference
  build_file = embed_phase.add_file_reference(product_ref)
  build_file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

  # Add target dependency
  main_target.add_dependency(target)

  puts "  ✅ Added target '#{name}'"
  target
end

puts "📦 Adding extension targets to BrainRot.xcodeproj..."
puts ""

# ─── 1. DeviceActivityMonitor Extension ─────────────────────────────────────
puts "1️⃣  DeviceActivityMonitor Extension"
add_extension_target(
  project,
  main_target,
  'DeviceActivityMonitorExtension',
  'com.safee.TouchGrass.DeviceActivityMonitor',
  dev_team,
  'DeviceActivityMonitorExtension',
  ['DeviceActivity', 'ManagedSettings']
)

# ─── 2. DeviceActivityReport Extension ──────────────────────────────────────
puts "2️⃣  DeviceActivityReport Extension"
add_extension_target(
  project,
  main_target,
  'DeviceActivityReportExtension',
  'com.safee.TouchGrass.DeviceActivityReport',
  dev_team,
  'DeviceActivityReportExtension',
  ['DeviceActivity', 'SwiftUI']
)

# ─── Save ────────────────────────────────────────────────────────────────────
project.save
puts ""
puts "✅ Project saved! Both extension targets added."
puts ""
puts "Targets now in project:"
project.targets.each { |t| puts "  - #{t.name} (#{t.product_type})" }
