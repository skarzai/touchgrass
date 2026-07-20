require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project = Xcodeproj::Project.open(project_path)

extensions = {
  'DeviceActivityMonitorExtension' => 'DeviceActivityMonitor',
  'DeviceActivityReportExtension' => 'DeviceActivityReport'
}

project.targets.each do |target|
  ext_suffix = extensions[target.name]
  next unless ext_suffix

  target.build_configurations.each do |config|
    # Match the main app's pattern: conditional bundle ID for device
    config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = "org.reactjs.native.example.BrainRot.#{ext_suffix}"
    config.build_settings['PRODUCT_BUNDLE_IDENTIFIER[sdk=iphoneos*]'] = "com.safee.TouchGrass.#{ext_suffix}"
  end

  puts "Fixed bundle IDs for #{target.name}"
end

project.save
puts "✅ Saved"
